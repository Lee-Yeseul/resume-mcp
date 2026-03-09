# Resume Generator MCP Server

공고 맞춤형 이력서 자동 생성 MCP 서버. Claude Code에서 채용 공고를 분석하여 최적화된 이력서를 자동 생성합니다.

## 역할 분담

- **MCP 서버**: 커리어 데이터 수집 + 템플릿 렌더링 + 파일 출력
- **LLM(Claude)**: 공고 분석 → 프로젝트 선별 → 콘텐츠 생성 → 이력서 작성

## 설치

```bash
cd ffff
npm install
npm run build
```

## 커리어 폴더 준비

MCP 서버가 읽을 커리어 데이터 폴더를 만듭니다:

```
my-career/
├── profile.yaml          # 또는 profile.md (프로필 정보)
├── templates/
│   └── default.html      # HTML 템플릿 (ffff/templates/에서 복사)
└── projects/
    ├── project-a/
    │   └── README.md     # 프로젝트 설명
    └── project-b/
        └── README.md
```

### profile.yaml 예시

```yaml
name: 홍길동
phone: 010-1234-5678
email: hong@example.com
github: https://github.com/honggildong

education:
  - school: OO대학교
    major: 컴퓨터공학
    period: 2018.03 - 2024.02

experience:
  - company: OO회사
    role: 프론트엔드 개발자
    period: 2024.03 - 현재
    description: |
      React, TypeScript 기반 SPA 개발

certifications:
  - name: 정보처리기사
    date: 2023.06
```

> `profile.md`로 자유 형식 마크다운도 지원합니다. 둘 다 있으면 yaml 우선.

### 프로젝트 README 예시

```markdown
---
period: 2024.01 - 2024.06
tech: [React, TypeScript, Node.js]
role: 프론트엔드 리드
---

# 프로젝트 이름

프로젝트 설명, 주요 기여, 성과 등을 자유롭게 작성합니다.
프론트매터(---) 부분은 선택사항입니다.
```

## MCP 서버 등록

커리어 폴더에서 실행:

```bash
cd /path/to/my-career
claude mcp add resume-generator node /path/to/ffff/dist/index.js
```

> 서버의 cwd가 커리어 폴더가 되어 자동으로 데이터를 읽습니다.

전역 등록 (모든 프로젝트에서 사용):

```bash
claude mcp add -s user resume-generator node /path/to/ffff/dist/index.js --cwd /path/to/my-career
```

## 사용법

Claude Code에서 채용 공고를 붙여넣고 요청하면 됩니다:

> "이 공고에 맞는 이력서 만들어줘"
>
> (공고 텍스트 붙여넣기)

Claude가 자동으로:

1. `fetch_career_data` → 프로필, 프로젝트, 템플릿 수집
2. 공고 분석 → 관련 프로젝트 선별 → 섹션별 콘텐츠 생성
3. `render_resume` → HTML 이력서 생성

결과는 `output/회사명-YYYY-MM-DD/` 폴더에 저장됩니다:

```
output/네이버-2026-03-05/
├── resume.html        # A4 이력서 (브라우저에서 Cmd+P로 PDF 변환)
├── resume.md          # 마크다운 버전 (render_resume_md 사용 시)
└── job_posting.txt    # 원본 공고 보관
```

## 도구 목록

| 도구 | 설명 |
|------|------|
| `fetch_career_data` | 프로필 + 프로젝트 + 템플릿 목록 수집 |
| `render_resume` | HTML 이력서 렌더링 (Handlebars 템플릿) |
| `render_resume_md` | 마크다운 이력서 생성 |
| `list_templates` | 사용 가능한 템플릿 목록 반환 |

## 기술 스택

- TypeScript + Node.js (ES Modules)
- @modelcontextprotocol/sdk (MCP Server)
- Handlebars (HTML 템플릿)
- js-yaml (YAML 파싱)
- gray-matter (프론트매터 추출)
- Zod (스키마 검증)
