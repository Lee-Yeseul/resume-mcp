# Resume Generator MCP Server 기획서

공고 맞춤형 이력서 자동 생성 MCP 서버

버전: 0.2.0 (Draft) | 작성일: 2026-03-05

---

## 1. 개요

로컬 폴더에 정리된 사용자의 커리어 정보(프로필, 프로젝트)를 기반으로, 채용 공고에 맞춤화된 이력서를 자동 생성하는 MCP 서버.

Claude Code MCP로 배포하여 사용한다. 사용자는 **지원할 회사의 채용 공고(JD)를 필수로 입력**하며, LLM이 공고를 분석하여 해당 포지션에 최적화된 이력서를 생성한다.

역할 분담:
- **MCP 서버**: 데이터 수집(로컬 파일 읽기) + 템플릿 렌더링 + 파일 출력
- **LLM(Claude)**: 공고 JD 분석 → 요구 역량 추출 → 프로젝트 선별 → 강조점 조절 → 지원동기 생성 → 말투/언어 조절

서버는 커리어 폴더를 작업 디렉토리(cwd)로 실행되며, 로컬 파일시스템에서 직접 데이터를 읽는다.

---

## 2. 커리어 레포지토리 구조

```
my-career/
├── profile.yaml 또는 profile.md   # 고정 정보 (이름, 연락처, 학력, 스킬, 경력)
├── templates/
│   ├── default.html          # 기본 이력서 HTML 템플릿
│   ├── minimal.html          # 미니멀 템플릿
│   └── ...                   # 사용자 커스텀 템플릿
├── projects/
│   ├── project-alpha/
│   │   └── README.md         # 자유 형식
│   ├── project-beta/
│   │   └── README.md
│   └── ...
├── output/                        # 생성된 이력서 출력 (자동 생성)
│   ├── 네이버-2026-03-05/
│   │   ├── resume.html
│   │   ├── resume.md
│   │   └── job_posting.txt        # 원본 공고 텍스트 보관
│   ├── 카카오-2026-03-05/
│   │   ├── resume.html
│   │   └── job_posting.txt
│   └── ...
```

---

## 3. MCP 도구 정의

### 3.1 fetch_career_data

서버의 작업 디렉토리(cwd)에서 프로필 + 프로젝트 데이터를 수집하여 구조화된 JSON으로 반환. 프로필 파일은 `profile.yaml` 또는 `profile.md`를 자동 감지한다.

| 파라미터 | 타입 | 필수 | 설명 |
|----------|------|------|------|
| (없음) | | | cwd의 커리어 폴더를 자동으로 읽음 |

**반환 예시 (프로필 파일 존재 시):**

```json
{
  "status": "ok",
  "profile_format": "yaml",            // 또는 "md"
  "profile": {
    // yaml인 경우: 파싱된 구조화 데이터
    // md인 경우: 마크다운 원문 텍스트 (LLM이 직접 해석)
    "name": "홍길동",
    "phone": "010-1234-5678",
    "email": "hong@example.com",
    "github": "https://github.com/honggildong",
    "blog": "https://honggildong.dev",
    "education": [...],
    "experience": [...],
    "certifications": [...]
  },
  "projects": [
    {
      "name": "project-alpha",
      "readme": "# Project Alpha\n프로젝트 설명...",
      "frontmatter": { "period": "2024.01-2024.06", "tech": ["React"] }
    }
  ],
  "available_templates": ["default", "minimal"]
}
```

**반환 예시 (프로필 파일 없을 때):**

```json
{
  "status": "missing_profile",
  "message": "프로필 파일(profile.yaml 또는 profile.md)을 찾을 수 없습니다.",
  "required_fields": ["name", "phone", "email"],
  "optional_fields": ["github", "blog", "education", "experience", "certifications"],
  "projects": [...],
  "available_templates": [...]
}
```

> 프로필 파일이 없으면 에러를 던지지 않고 `missing_profile` 상태를 반환한다. LLM은 이를 보고 사용자에게 채팅으로 필요한 정보를 질문하여 수집한 뒤, 해당 데이터로 이력서를 생성한다.

> LLM은 이 데이터를 받아 공고를 분석하고, 프로젝트를 선별하고, 각 섹션의 콘텐츠를 생성한다.

### 3.2 render_resume

LLM이 생성한 콘텐츠를 HTML 템플릿에 채워 완성된 이력서를 반환.

| 파라미터 | 타입 | 필수 | 설명 |
|----------|------|------|------|
| company | string | O | 회사명 (출력 폴더명에 사용) |
| job_posting | string | O | 원본 공고 텍스트 (job_posting.txt로 저장) |
| template | string | | 템플릿 이름 (기본: "default") |
| sections | object | O | LLM이 생성한 이력서 섹션 콘텐츠 |

**sections 구조:**

```json
{
  "name": "홍길동",
  "contact": "hong@example.com | 010-1234-5678 | github.com/honggildong",
  "motivation": "<p>지원동기 HTML...</p>",
  "experience_html": "<div>경력 HTML...</div>",
  "projects_html": "<div>프로젝트 HTML...</div>",
  "skills_html": "<div>스킬 HTML...</div>",
  "education_html": "<div>학력 HTML...</div>",
  "certifications_html": "<div>자격증 HTML...</div>"
}
```

**반환:** `output/{company}-{날짜}/` 폴더를 생성하고, `resume.html` + `job_posting.txt`를 저장. 파일 경로를 반환. (A4 규격, 브라우저에서 PDF 변환 가능)

### 3.3 render_resume_md

LLM이 생성한 콘텐츠를 마크다운 이력서로 반환. 템플릿 없이 구조화된 마크다운 생성.

| 파라미터 | 타입 | 필수 | 설명 |
|----------|------|------|------|
| company | string | O | 회사명 (출력 폴더명에 사용) |
| job_posting | string | O | 원본 공고 텍스트 (job_posting.txt로 저장) |
| sections | object | O | LLM이 생성한 이력서 섹션 콘텐츠 (마크다운) |
| format | string | | 마크다운 변형 (기본: "detailed", 옵션: "brief") |

**반환:** `output/{company}-{날짜}/` 폴더에 `resume.md` + `job_posting.txt`를 저장하고 파일 경로를 반환

### 3.4 list_templates

| 파라미터 | 타입 | 필수 | 설명 |
|----------|------|------|------|
| (없음) | | | cwd의 templates/ 폴더를 자동으로 읽음 |

**반환:** 사용 가능한 템플릿 이름 + 미리보기 정보 목록

---

## 4. 데이터 스키마

### 4.1 프로필 파일

`profile.yaml` 또는 `profile.md` 중 하나를 사용. 둘 다 있으면 yaml 우선.

**필수 필드:**
1. `name` — 이름
2. `phone` — 전화번호
3. `email` — 이메일

**선택 필드:**
4. `github` — GitHub 주소
5. `blog` — 블로그 및 포트폴리오 주소
6. `education` — 학력
7. `experience` — 경력
8. `certifications` — 자격증

**YAML 형식** (`profile.yaml`) — 구조화된 데이터, MCP 서버가 파싱:

```yaml
# 필수
name: 홍길동
phone: 010-1234-5678
email: hong@example.com

# 선택
github: https://github.com/honggildong
blog: https://honggildong.dev

education:
  - school: OO대학교
    major: 컴퓨터공학
    period: 2018.03 - 2024.02
    note: 학점 4.2/4.5

experience:
  - company: OO회사
    role: 프론트엔드 개발자
    period: 2024.03 - 현재
    description: |
      주요 서비스 프론트엔드 개발 담당
      React, TypeScript 기반 SPA 개발

certifications:
  - name: 정보처리기사
    date: 2023.06
```

**마크다운 형식** (`profile.md`) — 자유 형식, LLM이 직접 해석:

```markdown
# 홍길동

010-1234-5678 | hong@example.com

- GitHub: https://github.com/honggildong
- Blog: https://honggildong.dev

## 학력
- OO대학교 컴퓨터공학 (2018.03 - 2024.02, 학점 4.2/4.5)

## 경력
### OO회사 | 프론트엔드 개발자 (2024.03 - 현재)
- 주요 서비스 프론트엔드 개발 담당
- React, TypeScript 기반 SPA 개발

## 자격증
- 정보처리기사 (2023.06)
```

> md 형식은 작성이 자유롭고 직관적. yaml 형식은 구조가 보장되어 파싱이 정확함. 사용자 취향에 맞게 선택.

### 4.2 프로젝트 README

자유 형식. 다만 아래 정보가 포함되면 이력서 품질이 올라감:
- 프로젝트 목적 및 개요
- 사용 기술 스택
- 본인의 역할과 기여
- 성과 및 임팩트 (수치 포함 시 더 좋음)
- 기간

---

## 5. HTML 템플릿 시스템

템플릿은 Handlebars 사용. `{{{triple-stash}}}`로 HTML 이스케이프 방지, `{{#if}}`로 섹션 조건부 렌더링.

```html
<div class="resume">
  <header>
    <h1>{{name}}</h1>
    <div class="contact-info">{{contact}}</div>
  </header>

  {{#if motivation}}
  <section class="motivation">
    <h2>지원동기</h2>
    {{{motivation}}}
  </section>
  {{/if}}

  {{#if experience_html}}
  <section class="experience">
    <h2>경력</h2>
    {{{experience_html}}}
  </section>
  {{/if}}

  {{#if projects_html}}
  <section class="projects">
    <h2>프로젝트</h2>
    {{{projects_html}}}
  </section>
  {{/if}}

  {{#if skills_html}}
  <section class="skills">
    <h2>기술 스택</h2>
    {{{skills_html}}}
  </section>
  {{/if}}

  {{#if education_html}}
  <section class="education">
    <h2>학력</h2>
    {{{education_html}}}
  </section>
  {{/if}}

  {{#if certifications_html}}
  <section class="certifications">
    <h2>자격증</h2>
    {{{certifications_html}}}
  </section>
  {{/if}}
</div>
```

CSS 요구사항:
- `@page` 규칙으로 A4 사이즈 지정
- `page-break-inside: avoid`로 섹션 내 페이지 넘김 방지
- `print-color-adjust: exact`로 배경색 보존

> 상세 CSS는 `templates/default.html` 참조.

---

## 6. 기술 스택

| 영역 | 기술 | 비고 |
|------|------|------|
| 런타임 | Node.js | |
| 언어 | TypeScript | |
| MCP SDK | @modelcontextprotocol/server (@modelcontextprotocol/sdk) | MCP 서버 구현 |
| 파일 읽기 | Node.js fs | 로컬 파일시스템 직접 접근 |
| YAML 파싱 | js-yaml | profile.yaml 파싱 |
| 템플릿 엔진 | Handlebars | HTML 템플릿 렌더링 |
| 마크다운 파싱 | gray-matter | 프로젝트 README 프론트매터 추출 |

---

## 7. 동작 흐름

```
사용자: "이 공고에 맞는 이력서 만들어줘" + 공고 텍스트
  │
  ▼
[1단계] LLM → fetch_career_data() 호출
  │      MCP 서버: cwd에서 profile(yaml/md) + README들 + 템플릿 목록 읽기
  │      반환: 구조화된 커리어 데이터 JSON
  │
  ├─ status: "ok" → 2단계로 진행
  │
  └─ status: "missing_profile"
     │  LLM이 채팅으로 사용자에게 필수 정보 질문
     │  (이름, 이메일, 연락처, 경력, 스킬 등)
     │  수집 완료 후 2단계로 진행
  │
  ▼
[2단계] LLM이 직접 처리 (MCP 호출 없음)
  │      입력: 사용자가 제공한 채용 공고(JD) + 1단계 커리어 데이터
  │      - 공고 JD 분석 → 요구 역량/기술/인재상 추출
  │      - 커리어 데이터에서 공고와 관련성 높은 프로젝트 선별
  │      - 선별된 프로젝트의 강조점을 공고에 맞게 조절
  │      - 각 섹션 콘텐츠 생성 (경력, 프로젝트, 스킬, 지원동기)
  │      - 공고 톤에 맞는 말투/언어 조절
  │
  ▼
[3단계] LLM → render_resume(company, job_posting, template, sections) 호출
  │      MCP 서버:
  │        - output/{company}-{날짜}/ 폴더 생성
  │        - cwd/templates/에서 템플릿 로드 → Handlebars 렌더링
  │        - resume.html + job_posting.txt 저장
  │      반환: 출력 파일 경로
  │
  ▼
사용자: 브라우저에서 열기 → Cmd+P → PDF 저장
```

---

## 8. 에러 처리

| 상황 | 처리 방식 |
|------|-----------|
| profile 파일 없음 (yaml/md 모두 없음) | `missing_profile` 상태 반환 → LLM이 채팅으로 정보 수집 |
| profile.yaml 파싱 실패 | YAML 문법 오류 위치 포함하여 반환 |
| profile.md 읽기 실패 | 파일 인코딩 등 문제 안내 |
| projects/ 디렉토리 없거나 비어있음 | 경고와 함께 프로젝트 없이 진행 (프로필만으로 생성 가능) |
| templates/ 디렉토리 없음 | 에러 반환 + 디렉토리 생성 안내 |
| 지정 템플릿 없음 | 사용 가능한 템플릿 목록과 함께 에러 반환 |
| sections에 필수 필드 누락 | 누락된 필드 목록과 함께 에러 반환 |
| 파일 권한 오류 | 해당 파일 경로와 함께 권한 문제 안내 |

---

## 9. MCP 서버 설정

```json
// Claude Code MCP 설정
{
  "resume-generator": {
    "command": "node",
    "args": ["path/to/server.js"],
    "cwd": "/path/to/my-career"
  }
}
```

- 서버의 cwd를 커리어 폴더로 지정하면 별도 파라미터 없이 바로 동작
- GitHub 의존성 없음 — 인증, 토큰, rate limit 불필요

---

## 10. 향후 고려사항

- 이력서 히스토리 관리
- 커버레터 생성 도구 추가
- 다국어 이력서 동시 생성 (한/영)
- 서버사이드 PDF 생성 (Puppeteer)
- 이력서 길이 제어 (`max_pages` 파라미터)
- GitHub 레포 원격 읽기 지원 (octokit 연동, 현재는 로컬만)
