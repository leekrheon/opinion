/* 한국어/영어 전환.
   원문(한국어)은 index.html·fandom.js·crowd.js에 그대로 두고, 영어를 고르면 화면에 나온 글자만 바꾼다.
   - TEXT: "한국어 => 영어". 새 문구를 추가하면 여기에도 한 줄 추가한다. 앞부분만 적고 …로 끝내면 그 말로 시작하는 문장 전체를 뜻한다.
   - 영어 쪽의 <0>…</0>, <1/>은 원문 안의 태그(강조·링크·줄바꿈)를 순서대로 가리킨다.
   - 영어 앞에 빈칸을 두 칸 두면 앞 글자(숫자 등)와 한 칸 띄운다.
   - RULES: 숫자가 들어가는 문구.
   - SKIP: 댓글·영상 제목처럼 사용자가 쓴 글은 바꾸지 않는다. */
(()=>{
const TEXT=String.raw`
Opinionㅣ한 눈에 보는 유튜브 여론 => Opinion | YouTube opinion at a glance
유튜브 여론을 가장 재밌고 심도 있게 보는 방법 => The most fun, in-depth way to read YouTube opinion
어떤 영상의 분석이 필요하신가요? => Which video should we analyze?
Youtube 링크를 입력해주세요. => Enter a YouTube link.
YouTube URL 또는 영상 ID => YouTube URL or video ID
분석 시작하기 => Start analysis
KEY를 모르신다면 … => No key yet? Contact <0/>.
API가 과도하게 소모될 수 있어요! 정밀 분석이 필요하신 게 맞죠? => This can use a lot of API quota! Do you really need this much detail?
오늘 무료 횟수를 모두 사용했어요 => You've used all your free analyses today
내일 자정(00:00)에 자동으로 초기화돼요 => Resets automatically at midnight (00:00 KST)
더 많이 사용하려면 로그인 화면의 … => To run more, open <0>BYOK</0> on the login screen<1/> and add your own YouTube and AI keys.
확인 => OK
키 입력 화면으로 => Go to key entry
키 2개 만들기, 처음이어도 괜찮아요 => Create two keys, even if it's your first time
컴퓨터로 하면 더 편하고, 처음이면 10~15분쯤 걸려요. 위에서부터 하나씩 따라 하면 돼요. => It's easier on a computer and takes about 10–15 minutes the first time. Just follow the steps from the top.
이미 키가 2개 있어요바로 입력하러 가기 => <0>I already have both keys</0>Go enter them
API 키가 뭐예요? => What is an API key?
Opinion이 유튜브나 AI에게 일을 부탁할 때 … => It's a <0>pass</0> Opinion shows when it asks YouTube or the AI to do something. It's a long string of letters and numbers. With your own pass you use your own quota, so Opinion's limit of 5 a day no longer applies.
1. YouTube 키 => 1. YouTube key
영상의 댓글을 가져와요 => Fetches the video's comments
무료 · 하루 사용량 있음 => Free · daily quota
2. AI 키 => 2. AI key
댓글의 감정을 읽고 요약해요 => Reads emotions and writes summaries
유료 · 쓴 만큼 차감 => Paid · pay as you go
첫 번째 키YouTube 키 만들기 => <0>First key</0>Create a YouTube key
구글에서 만들어요. 구글 계정(Gmail)만 있으면 되고 돈은 들지 않아요. => You create it at Google. All you need is a Google account (Gmail), and it's free.
구글 클라우드에 들어가기 => Open Google Cloud
아래 버튼을 눌러 구글 계정으로 로그인해요. => Press the button below and sign in with your Google account.
약관 창이 뜨면 체크하고 … => If the terms appear, tick the box and press <0>Agree and continue</0>.
구글 클라우드 열기 => Open Google Cloud
무료 체험이나 카드 등록을 권하는 창이 떠도 하지 않아도 돼요. YouTube 키는 카드 없이 만들 수 있어요. => You can ignore any prompt to start a free trial or add a card. A YouTube key doesn't need one.
프로젝트 만들기 => Create a project
화면 맨 위의 프로젝트 선택을 눌러요. => Press <0>Select a project</0> at the top of the page.
창 오른쪽 위의 새 프로젝트를 눌러요. => Press <0>New project</0> at the top right of the window.
이름을 아무거나 적고 만들기를 눌러요. => Type any name and press <0>Create</0>.
다시 맨 위를 눌러 방금 만든 프로젝트를 골라요. => Press the top bar again and pick the project you just made.
프로젝트는 키를 담아 두는 폴더 같은 거예요. … => A project is like a folder for your keys. Any simple name such as <0/> is fine.
유튜브 기능 켜기 => Turn on the YouTube API
아래 버튼을 눌러 YouTube Data API v3 페이지를 열어요. => Press the button below to open the <0/> page.
맨 위에 내 프로젝트 이름이 보이는지 확인해요. => Check that your project name is shown at the top.
파란색 사용 버튼을 눌러요. => Press the blue <0>Enable</0> button.
YouTube Data API v3 열기 => Open YouTube Data API v3
키 만들고 복사하기 => Create and copy the key
아래 버튼으로 사용자 인증 정보 페이지를 열어요. => Use the button below to open the <0>Credentials</0> page.
위쪽의 + 사용자 인증 정보 만들기를 … => Press <0>+ Create credentials</0> at the top and choose <1>API key</1>.
키 제한에서 YouTube Data API v3를 … => Under <0>API restrictions</0>, tick <1/>. Leave the service account option unticked.
만들기를 누르고, 나온 키를 … => Press <0>Create</0>, copy the key and paste it into a note.
사용자 인증 정보 열기 => Open Credentials
AIzaSy로 시작하는 39자리면 … => If it starts with <0/> and has 39 characters, you copied it correctly.
두 번째 키AI 키 만들기 => <0>Second key</0>Create an AI key
OpenRouter라는 곳에서 만들어요. 여러 회사의 AI를 충전금 하나로 쓰게 해 주는 서비스예요. 영어 사이트지만 누를 버튼은 몇 개 안 돼요. => You create it at OpenRouter, a service that lets you use many companies' AI models with one balance. There are only a few buttons to press.
OpenRouter에 가입하기 => Sign up for OpenRouter
아래 버튼을 눌러 사이트를 열어요. => Press the button below to open the site.
Sign up을 누르고 … => Press <0/> and join with your Google account.
OpenRouter 열기 => Open OpenRouter
크레딧 충전하기 => Add credits
아래 버튼으로 Credits 페이지를 열어요. => Use the button below to open the <0/> page.
Add Credits를 누르고 카드를 등록해요. => Press <0/> and add your card.
처음이라면 5달러면 충분해요. => <0>5 dollars</0> is plenty to start with.
크레딧 페이지 열기 => Open the Credits page
카드로 5달러를 충전하면 … => Adding $5 by card costs $5.80 including the fee (tax not included). Analyzing 1,000 comments costs about $0.03–0.05, so $5 covers roughly 100 analyses. This is an estimate and depends on comment length.
자동 충전(Auto Top-Up)은 … => Keep Auto Top-Up off so you never pay more than you added. If you are a minor, check with a parent or guardian before paying.
아래 버튼으로 API Keys 페이지를 열어요. => Use the button below to open the <0/> page.
Create 버튼을 누르고 이름에 … => Press <0/> and type <1/> as the name.
Credit limit에 5를 … => Set <0/> to <1/> so this key can never spend more than $5.
키를 만든 뒤 바로 복사해 메모장에 붙여 둬요. => Copy the key as soon as it's created and paste it into a note.
API Keys 페이지 열기 => Open the API Keys page
이 키는 만든 직후 한 번만 … => This key is shown <0>only once, right after you create it</0>. If you miss it, delete it and make a new one. It should start with <1/>.
이제 붙여넣기만 하면 끝이에요 => Now just paste them in
로그인 화면의 BYOK에서 … => In BYOK on the login screen, put the key starting with <0/> in the first box and the key starting with <1/> in the second, then press <2>Start</2>. You stay logged in for about 4 hours. After that you need to enter both keys again, so keep them safe.
자주 묻는 질문 => FAQ
정말 무제한이에요? => Is it really unlimited?
Opinion은 횟수를 막지 않아요. … => Opinion doesn't limit how often you run it. Google does set a daily quota on YouTube keys (10,000 by default), and reading 1,000 comments uses about 10. The AI key works for as long as you have credit.
키를 넣어도 안전해요? => Is it safe to enter my keys?
두 키는 암호화해서 분석할 때만 … => Both keys are encrypted, used only during analysis and never stored on our server. Treat keys like passwords: don't show them to anyone or post them online.
키가 안 된다고 나와요 => It says my key doesn't work
앞뒤가 잘리지 않았는지 보고 … => Check that nothing was cut off and copy it again. If you just created the YouTube key, try again in about 5 minutes. For the AI key, check that you have credit left.
이제 그만 쓰고 싶어요 => I want to stop using it
키를 만든 페이지에서 키를 삭제하면 바로 쓸 수 없게 돼요. => Delete the key on the page where you created it and it stops working right away.
키 2개 준비했어요 => I have both keys
또는 => or
돌아가기 => Back
API KEY 입력 => Enter API keys
게스트 무료 분석 => Free guest analyses
회 남음 => left
내 키 2개만 넣으면 횟수 제한 없이 쓸 수 있어요. => Add your own two keys to use Opinion without a daily limit.
키가 처음이신가요?발급 방법을 처음부터 알려드려요 => <0>New to API keys?</0>We'll walk you through it from the start
댓글을 가져와요 => Fetches comments
2. AI 키 (OpenRouter) => 2. AI key (OpenRouter)
댓글의 감정을 읽어요 => Reads emotions in comments
시작하기 => Start
시작하기 ✓ => Start ✓
키는 암호화해서만 쓰고 서버에 저장하지 않아요. => Keys are always encrypted and never stored on our server.
내장된 API를 사용해 바로 분석을 시작합니다. … => Start right away with the built-in API.<0/> <1>No key needed. Free up to 5 times a day.</1>
지금 바로 시작하기 => Start now
4자리 PIN 코드로 접속하세요. => Enter your 4-digit PIN.
어떤 여론을 읽어볼까요? => Whose opinion shall we read?
가장 심도 있게 유튜브 영상을 파악해요 => The deepest way to understand a YouTube video
대시보드 => Dashboard
분석 결과 => Results
요약 => Summary
워드클라우드 => Word cloud
시계열 => Timeline
감정 분석 => Emotions
팬덤 => Fandom
내보내기 및 데이터 => Export & data
오늘 => Today
이용약관 및 개인정보 => Terms & privacy
분석 히스토리 => History
로그아웃 => Log out
문의하기 => Contact us
인스타그램 DM으로 문의하기 => Contact us by Instagram DM
관리자 대시보드 => Admin dashboard
관리자로 다시 로그인해 주세요. => Please log in again as an admin.
서비스를 고치고 오류를 찾기 위해 아래 내용을 횟수로 기록하며, 운영자만 볼 수 있습니다. => To improve the Service and find errors, we record counts of the following. Only the operator can see them.
열어 본 화면과 머문 시간, 누른 버튼의 종류 => Pages opened, time spent on them, and the types of buttons clicked
분석한 시각, 고른 댓글 수, 모은 댓글 수, 걸린 시간, 성공 여부와 오류 종류 => Time of each analysis, comment count selected and collected, duration, whether it succeeded, and the type of error
로그인 방식, 기기·운영체제·브라우저 종류, 언어, 국가, 유입된 사이트 주소(도메인만), 화면을 여는 데 걸린 시간 => Login type, device, operating system and browser type, language, country, referring site (domain only), and page load time
처음 방문인지 다시 방문인지. 이를 위해 이용자의 브라우저에 마지막 방문 날짜만 저장하며, 날짜 자체는 서버로 보내지 않습니다. => Whether a visit is new or returning. For this, only the last visit date is stored in your browser; the date itself is not sent to our server.
분석 완료 => Analysis finished
방문당 이용 시간 => Time per visit
방문당 분석 => Analyses per visit
분석당 모은 댓글 => Comments per analysis
화면 여는 시간 => Page load time
방문 한 번에 어디까지 갔는지 => How far each visit goes
로그인 횟수 => Logins
분석 종류 => Analysis type
댓글 정렬 => Comment sort
처음·다시 방문 => New and returning
처음 방문 => New
같은 날 다시 방문 => Back the same day
7일 안에 다시 방문 => Back within 7 days
7일 지나 다시 방문 => Back after 7 days
알 수 없음 => Unknown
운영체제 => Operating system
분석이 많은 시간대 => Busiest hours for analyses
영상 주소와 제목, 댓글 내용, 찾아본 단어, API KEY, IP 주소는 이 기록에 남기지 않습니다. => Video addresses and titles, comment text, words you look up, API keys, and IP addresses are not kept in these records.
하루 방문자 수는 매일 바뀌는 되돌릴 수 없는 값으로 인원만 세며, 누가 방문했는지는 알 수 없습니다. => Daily visitors are only counted, using an irreversible value that changes every day, so we cannot tell who visited.
기록은 날짜별로 보관하며 90일 뒤 자동 삭제됩니다. => Records are kept by day and deleted automatically after 90 days.
Upstash (Upstash, Inc.) — … => <0>Upstash (Upstash, Inc.)</0> — stores the usage statistics above. No personally identifying information is passed on. The <1>Upstash Privacy Policy</1> applies
한국 시간 기준 => Korea time
업데이트 => updated
기간 => Period
새로고침 => Refresh
API 상태 => API status
게스트 YouTube 키 => Guest YouTube key
게스트 예비 키 => Guest backup key
멤버스 YouTube 키 => Members YouTube key
AI 키 => AI key
남은 한도 => Limit left
오늘 사용 => Used today
이번 달 사용 => Used this month
정상 => Working
할당량 소진 => Quota used up
키 오류 => Key error
설정 안 됨 => Not set
확인 못 함 => Couldn't check
기록을 불러오지 못했어요 => Couldn't load records
기록을 불러오는 중이에요. => Loading records.
기록 저장소를 연결해 주세요 => Connect a place to store records
저장소가 응답하지 않아요. 잠시 후 새로고침해 주세요. => The storage isn't responding. Please refresh shortly.
이용 내역과 오류를 쌓아 둘 저장소가 아직 없어요. 연결한 뒤부터 기록이 쌓여요. => There is no storage for usage and errors yet. Records start once it is connected.
Vercel에서 opinion 프로젝트의 Storage 메뉴를 열어요. => Open the Storage menu of the opinion project in Vercel.
Upstash의 Redis를 골라 무료 요금제로 만들어요. => Choose Redis by Upstash and create it on the free plan.
opinion 프로젝트에 연결하고 다시 배포해요. => Connect it to the opinion project and redeploy.
앞 기간보다 => vs previous period
방문자 => Visitors
날마다 센 수의 합 => Sum of daily counts
방문 => Visits
분석 횟수 => Analyses
분석 완료율 => Completion rate
평균 분석 시간 => Avg. analysis time
모은 댓글 => Comments collected
확인이 필요한 오류 => Errors to check
전체 오류 => All errors
문의 버튼 클릭 => Contact clicks
오류 화면에서 => From error messages
시간대별 추이 => Trend by hour
날짜별 추이 => Trend by day
완료·일부 수집·도중에 나감 => Completed, partial, or left midway
실패 => Failed
일부 수집 => Partial
도중에 나감 => Left midway
오류 => Errors
화면별 이용 => Usage by page
화면 => Page
열어 본 횟수 => Views
평균 머문 시간 => Avg. time
많이 누른 버튼 => Most clicked buttons
로그인 방식별 분석 => Analyses by login type
고른 댓글 수 => Comment count selected
기기 => Device
브라우저 => Browser
언어 => Language
유입 경로 => Referrers
직접 방문·알 수 없음 => Direct or unknown
국가 => Country
많이 쓰는 시간대 => Busiest hours
오류 종류 => Error types
사용자가 해결할 수 있거나 정상적인 제한 => User-fixable or expected limits
최근 오류 => Recent errors
이 기간에는 오류가 없어요. => No errors in this period.
최근 분석 내역 => Recent analyses
아직 기록이 없어요. => No records yet.
그 밖에 => Others
시각 => Time
로그인 => Login
위치 => Location
종류 => Type
결과 => Result
정렬 => Sort
고른 수 => Selected
걸린 시간 => Duration
영상 분석 => Video analysis
게스트 => Guest
멤버스 => Members
로그인 전 => Before login
모바일 => Mobile
태블릿 => Tablet
한국어 => Korean
영어 => English
내보내기 => Export
삼성 인터넷 => Samsung Internet
웨일 => Whale
카카오톡 => KakaoTalk
인스타그램 => Instagram
네이버 앱 => NAVER app
기타 => Other
분석 시작 => Start analysis
댓글 수 고르기 => Choose comment count
인기순·최신순 => Top or newest
히스토리 열기 => Open history
지난 분석 열기 => Open past analysis
히스토리 지우기 => Clear history
이용약관 => Terms
키 발급 안내 => Key guide
BYOK 로그인 => BYOK login
게스트 로그인 => Guest login
멤버스 로그인 => Members login
언어 바꾸기 => Change language
CSV 내려받기 => Download CSV
JSON 내려받기 => Download JSON
단어 눌러 보기 => Look up a word
워드클라우드 필터 => Word cloud filter
시계열 필터 => Timeline filter
시계열 그래프 => Timeline chart
군중 화면 => Crowd view
군중 확대·축소 => Crowd zoom
차단어 추가 => Add blocked word
댓글 필터 => Comment filter
댓글 더 보기 => More comments
댓글 흐름 조작 => Comment stream controls
답글 예시 복사 => Copy example reply
유튜브 영상 열기 => Open YouTube video
팬덤 탭 => Fandom tabs
오류에서 문의하기 => Contact from an error
YouTube 할당량 소진 => YouTube quota used up
YouTube 권한 오류 => YouTube permission error
댓글이 막힌 영상 => Comments turned off
없는 영상 => Video not found
YouTube 연결 불안정 => YouTube connection unstable
YouTube 요청 거절 => YouTube rejected the request
AI 분석 실패 => AI analysis failed
사용자 AI 키 문제 => User's AI key problem
AI 솔루션 실패 => AI response plan failed
AI 요약 실패 => AI summary failed
로그인 만료 => Login expired
인터넷 끊김 => Offline
요청이 너무 많음 => Too many requests
게스트 횟수 소진 => Guest limit reached
게스트 로그인 실패 => Guest login failed
멤버스 코드 틀림 => Wrong Members code
멤버스 로그인 실패 => Members login failed
BYOK 키 확인 실패 => BYOK key check failed
잘못된 주소 => Invalid address
화면 코드 오류 => Page script error
관리자에게 문의하기 => Contact the admin
관리자에게 문의해 주시면 빠르게 처리해 드릴게요. 보통 10~20분 안에 답장이 와요. => Contact the admin and we'll fix it quickly. We usually reply within 10–20 minutes.
최근 분석한 영상 목록입니다 => Videos you analyzed recently
아직 분석 기록이 없어요 => No history yet
YouTube 링크를 분석하면여기에 기록이 쌓여요 => Analyze a YouTube link<0/>and it will show up here
기록 전체 삭제 => Delete all history
인기순 => Top
최신순 => Newest
분석 => Analyze
분석 중인 영상 => Current video
연결 중... => Connecting...
긍정 => Positive
부정 => Negative
중립 => Neutral
전체 => All
일시정지 => Pause
재생 => Play
긍/부정 감정 분포 => Positive / negative split
여론 대응 솔루션 => Response plan
수집 댓글 => Comments collected
분석에 사용된 전체 댓글 수 => Total comments used in this analysis
감정 강도 => Emotion strength
감정 키워드 => Emotion keywords
감정분포도 => Emotion map
동그라미를 클릭해보세요! => Click a dot!
총 => Total
개 댓글 => comments
← 첫 댓글 => ← First comment
최근 댓글 → => Latest comment →
단어를 클릭해 상세 댓글을 살펴보세요. => Click a word to read its comments.
제외 단어 관리 => Excluded words
워드클라우드·빈도 분석에서 제외할 단어를 직접 추가하세요 => Add words to leave out of the word cloud and frequency list
제외할 단어 입력 (예: 진짜, ㅋㅋ, 구독) => Word to exclude (e.g. really, lol, subscribe)
추가 => Add
삭제 => Delete
아직 추가된 제외 단어가 없습니다. => No excluded words yet.
워드클라우드 실시간 반영 중... => Updating the word cloud...
AI 분석 요약 => AI summary
인게이지먼트 지표 => Engagement
좋아요 TOP 5 => Top 5 by likes
시간별 감정 흐름 => Emotion over time
전체 비율 => Overall share
그래프의 구간을 클릭하면 그 시간대 주요 키워드를 볼 수 있어요 => Click a section of the chart to see its top keywords
타임라인 => Timeline
막대를 클릭하면 해당 구간 댓글을 볼 수 있어요 · 깜빡이는 막대는 댓글이 급증한 인기 시점이에요 => Click a bar to read its comments · Blinking bars mark a surge in comments
시간대별 주요 키워드 => Top keywords by period
각 시간 구간에서 가장 많이 등장한 단어 TOP 5 · 카드를 클릭하면 해당 구간 댓글을 볼 수 있어요 => Top 5 words in each period · Click a card to read its comments
PDF 보고서 => PDF report
댓글 => Comments
좋아요 => Likes
감정 => Emotion
더 보기 => Show more
더보기 => More
YouTube URL 붙여넣기 => Paste a YouTube URL
영상 페이지 주소창의 URL을 복사해 … => Copy the URL from the video page and paste it here. Short links from <0/> work too.
건너뛰기 => Skip
다음 => Next
이전 => Previous
메뉴 => Menu
닫기 => Close
댓글 수 선택 => Choose how many comments
분석할 댓글 최대 개수예요. 숫자가 클수록 더 정밀하지만 시간과 API를 더 소모해요. => The maximum number of comments to analyze. More is more precise but takes longer and uses more API quota.
정렬 방식 => Sort order
인기순은 좋아요 많은 대표 댓글을, … => <0>Top</0> collects the most-liked comments. <1>Newest</1> collects the latest ones to show opinion right now.
분석 결과 보기 => See the results
분석이 완료되면 여기서 … => When the analysis is done, choose <0>Summary · Word cloud · Timeline · Emotions</0> and more here.
게스트 하루 할당량 => Guest daily limit
게스트 모드는 하루 5회까지 무료로 … => Guest mode gives you <0>5</0> free analyses a day. Check how many you have left here.<1/><2/>The limit resets every day at <3>midnight (00:00 KST)</3>. To run more, add your own YouTube and AI keys in <4/>.
YouTube URL을 입력하세요... => Enter a YouTube URL...
영상 URL => Video URL
유튜브에서 영상 보기 => Watch on YouTube
이용약관 및 개인정보 처리방침 => Terms of Service & Privacy Policy
Opinion by IMBY · 최종 수정 2026년 12월 => Opinion by IMBY · Last updated December 2026
서비스 이용약관 => Terms of Service
개인정보 처리방침 => Privacy Policy
YouTube API 이용 => YouTube API
면책조항 => Disclaimer
서비스를 이용하기 전 본 약관을 … => Please read these terms before using the service. By accessing or continuing to use it, you are <0>deemed to have agreed</0> to the terms and privacy policy below. If you do not agree, please stop using the service immediately.
제1조 서비스 개요 => Article 1. About the service
Opinion(이하 '서비스')은 … => Opinion (the "Service") is a web service that collects and analyzes comments on YouTube videos and visualizes public opinion. It is operated by Opinion by IMBY. Contact: <0/>. The Service reads public comment data through YouTube Data API v3 and does not access private or deleted content.
제2조 이용 자격 및 방법 => Article 2. Eligibility and use
만 14세 이상이면 … => Anyone aged 14 or older may use the Service. Children under 14 may not.
게스트 모드는 1일 5회 … => Guest mode offers 5 free analyses a day and resets automatically at midnight (00:00 KST).
자신의 YouTube Data API KEY와 … => If you register your own YouTube Data API key and OpenRouter API key, the Service sets no limit of its own, and you can use it within each key's quota and credit.
서비스는 공개된 YouTube 댓글에 한해서만 … => The Service works <0>only with public YouTube comments</0> and does not access private or deleted comments.
제3조 금지 행위 => Article 3. Prohibited conduct
사용자는 아래 행위를 … => You must not do any of the following. If you do, the operator may restrict your use without prior notice.
자동화 스크립트·봇 등을 … => Making excessive API calls or overloading the Service with automated scripts, bots or similar means
서비스를 통해 수집한 데이터의 … => Commercially redistributing data collected through the Service, or selling processed versions of it, without permission
타인의 API KEY를 … => Using another person's API key without permission
YouTube 이용약관, 개인정보보호법 … => Using the Service in a way that violates the YouTube Terms of Service, the Personal Information Protection Act or other applicable law
서비스의 정상적인 운영을 … => Any act that interferes with the normal operation of the Service
제4조 약관의 변경 => Article 4. Changes to these terms
운영자는 필요한 경우 약관을 … => The operator may change these terms when necessary. Changes are announced in the Service or by email <0>at least 7 days</0> before they take effect, or <1>30 days</1> before if they are unfavorable to users. If you continue to use the Service after the notice, you are deemed to have agreed to the changed terms.
제5조 서비스 변경 및 중단 => Article 5. Changes to and suspension of the Service
운영자는 기술적·운영상 사유로 … => The operator may change or suspend all or part of the Service for technical or operational reasons. Foreseeable changes are announced in advance. In unavoidable cases (server failure, changes to external API policies and so on) notice may be given afterwards. The operator is not liable for resulting damage unless it acted intentionally or with gross negligence.
제6조 준거법 및 관할 => Article 6. Governing law and jurisdiction
본 약관은 대한민국 법령에 … => These terms are interpreted under the laws of the Republic of Korea, and the courts of the Republic of Korea have exclusive jurisdiction over disputes about use of the Service.
시행일: 2025년 1월 1일 · 최종 수정: 2026년 4월 => Effective January 1, 2025 · Last updated April 2026
시행일: 2025년 1월 1일 · 최종 수정: 2026년 12월 => Effective January 1, 2025 · Last updated December 2026
Opinion은 회원가입 없이 이용하며, … => <0>Opinion works without sign-up and does not ask for account details such as your name or email.</0><1/>We do not store comments in a server database or sell data. Information processed automatically, such as access logs, is listed in full below.
수집하는 정보 => Information we collect
① 수집하지 않는 정보 => ① Information we do not collect
이름, 이메일, 전화번호 수집 없음 => <0>Name, email, phone number</0>: not collected
결제 정보 수집 없음 => Payment information: not collected
기기 고유 식별자(IMEI, MAC 등) 수집 없음 => Unique device identifiers (IMEI, MAC, etc.): not collected
위치 정보 수집 없음 => Location: not collected
② 브라우저 로컬 저장 (기기 내 한정) => ② Browser local storage (on your device only)
아래 정보는 사용자 기기의 … => The information below is stored in <0>your device's browser (localStorage)</0> and not in a server database.
게스트 분석 횟수 — … => <0>Guest analysis count</0> — to manage the daily free limit (resets at midnight)
분석 히스토리 — … => <0>Analysis history</0> — information about the videos you analyzed, the comments collected (text, likes, time written, replies) and the results. Up to the 30 most recent entries are kept for <1>up to 30 days</1> from the date of analysis, and expired entries are deleted automatically when you open the Service. Commenters' names and channel IDs are not included. You can delete it by pressing <2>'Delete all history'</2> in History or by clearing the site data in your browser
안내 확인 여부 — … => <0>Guide status</0> — a marker so that the BYOK guide and the first-use guide are shown only once
로그인 상태 — … => <0>Login status</0> — your login method and expiry time, so that you stay logged in after a refresh. API keys and member codes are not stored (deleted when you log out)
운영자는 이 저장 내용을 … => The operator cannot see this stored data. People who share the same device and browser can, so please delete your history after using a shared device. Your language choice is also stored here.
③ YouTube 댓글 데이터 => ③ YouTube comment data
YouTube API Services로 공개된 … => We fetch <0>public video information and comments</0> (text, likes, time written, replies) through YouTube API Services and use them only for opinion analysis.
가져온 댓글은 서버를 거쳐 … => Fetched comments pass through our server to your browser and are <0>not stored in a server database.</0> Finished results remain in the analysis history described in ②.
감정 분석, 요약, 솔루션을 … => To produce the emotion analysis, summary and response plan, we send <0>comment text, the video title and the channel name</0> to an AI service (OpenRouter). Commenters' names and channel IDs are not sent.
팬덤(베타)은 두 영상에 … => Fandom (beta) briefly uses <0>commenters' public channel IDs</0>, in browser memory only, to count people who commented on both videos. They are not displayed or stored, and they disappear when you refresh or close the tab.
본인이 쓴 댓글의 처리에 … => To ask how a comment you wrote is processed, or to request its deletion, use the contact below. If you delete a comment on YouTube, it is not included in later analyses.
CSV·JSON 등 내보내기 … => Export files such as CSV and JSON are created only when you run the export yourself.
④ API KEY 처리 => ④ API keys
입력하신 YouTube API KEY와 … => The YouTube and OpenRouter API keys you enter are <0>exchanged for a session token immediately in server memory</0> and are never stored in plain text in the browser or a server database. The encrypted token is kept only in a secure cookie that page code cannot read, and it is deleted after 4 hours or when you log out.
⑤ 쿠키 => ⑤ Cookies
서비스 이용에 꼭 필요한 … => We use only cookies that are essential to the Service, and no advertising cookies.
로그인 쿠키 — … => <0>Login cookie</0> — encrypted session token (expires after 4 hours, deleted when you log out)
멤버스 코드 보호 쿠키 — … => <0>Member code protection cookie</0> — number of wrong code attempts (expires after 1 hour)
게스트 횟수 쿠키 — … => <0>Guest count cookie</0> — number of free analyses used today (expires at midnight KST)
⑥ 서버 접속 로그 (자동 수집) => ⑥ Server access logs (collected automatically)
서비스 서버는 모든 HTTP … => The server <0>automatically records</0> the items below for every HTTP request. These are standard access logs collected by the server infrastructure (Vercel), without separate code.
IP 주소 — … => <0>IP address</0> — used only to detect and block abnormal access and DDoS attacks and to prevent excessive API calls. It is also held briefly in server memory to limit the number of requests. To count daily guest analyses, your IP address and browser type are turned into a value that cannot be reversed, kept on the server, and expire at midnight KST. It is not used to identify or track individuals.
요청 시각 — … => <0>Request time</0> — to find the cause of outages and debug
HTTP 상태코드 및 엔드포인트 — … => <0>HTTP status code and endpoint</0> — to monitor errors and keep the Service stable
위 로그는 최대 30일간 … => These logs are <0>kept for up to 30 days</0> and then deleted automatically. They are not used for anything other than operation and security and are not given to third parties, except where required by law in response to a lawful request from an investigative authority.
⑦ 서비스 이용 통계 (Vercel Analytics) => ⑦ Usage statistics (Vercel Analytics)
본 서비스는 Vercel Analytics를 … => The Service uses <0/> to collect aggregate statistics such as page views and visitor counts. The data is aggregated so that individuals cannot be identified and is used only to improve the Service. For how Vercel processes data, see the <1>Vercel Privacy Policy</1>.
제3자 서비스 => Third-party services
본 서비스는 아래 제3자 … => The Service uses the third-party services below, and each one's own privacy policy applies. Information may be processed on servers outside your country in the process.
YouTube API Services (Google LLC) — … => <0/> — provides video information, comments and thumbnails. By using the Service you also agree to the <1>YouTube Terms of Service</1>. The <2>Google Privacy Policy</2> applies
OpenRouter (OpenRouter, Inc.) — … => <0/> — relays AI analysis requests. Comment text, video titles and channel names are sent and are processed through OpenRouter by AI model providers such as Google. The <1>OpenRouter Privacy Policy</1> applies
Vercel (Vercel Inc.) — … => <0/> — provides hosting and Analytics. The <1>Vercel Privacy Policy</1> applies
jsDelivr, unpkg — … => <0/> — provide font and display program files. Connection information such as your IP address may be passed on when these files are downloaded
개인정보 관련 문의 => Privacy contact
서버 로그나 댓글 처리에 … => For privacy questions, including requests to view or delete server logs or comment data, contact <0/>. We reply within 7 business days of receiving your request.
본 서비스는 YouTube API Services(YouTube … => The Service uses <0/> (YouTube Data API v3). By using it you also agree to the <1>YouTube Terms of Service</1>. The emotion analysis, summaries and core fan figures are not provided by YouTube. Opinion calculates them separately.
YouTube API 서비스 이용 안내 => Use of YouTube API Services
준수 사항 => Compliance
본 서비스는 YouTube API Services Terms … => The Service complies with the YouTube API Services Terms of Service (<0>link</0>).
YouTube 댓글 데이터는 … => YouTube comment data is collected <0>only from publicly accessible information</0>.
수집된 데이터는 단순 … => Collected data is used only for opinion analysis and visualization and is not resold commercially.
Google이 API 사용에 관한 … => If Google requests deletion of data obtained through the API, we comply immediately.
API 할당량 및 책임 => API quota and responsibility
게스트 모드는 운영자가 … => Guest mode uses a built-in API key provided by the operator and runs within Google's daily quota (10,000 units).
사용자 본인의 API KEY를 … => If you use your own API key, <0>you</0> are responsible for managing its quota and complying with Google's policies.
OpenRouter API KEY를 등록한 … => If you register an OpenRouter API key, AI analysis costs are deducted from that key's credit and are paid by <0>you</0>.
API KEY의 노출·도용으로 … => The operator is not liable for quota overruns or charges caused by exposure or theft of an API key.
데이터 사용 제한 => Limits on data use
YouTube API를 통해 수집한 … => We do not build or store an independent database of data collected through the YouTube API.
댓글 작성자의 공개 채널 ID는 … => Commenters' public channel IDs are used briefly, in browser memory only, to count the same person in Fandom (beta). They are not displayed or stored. Profile pictures are not used.
수집한 댓글 내용·좋아요 수·… => Collected comment text, likes and times are not stored on the server. They remain only in the analysis history in your browser, up to the 30 most recent entries and for up to 30 days. You can delete them at any time.
Google 정책 관련 외부 링크 => External links to Google policies
YouTube API Terms 기준: 2024년 · 최종 수정: 2026년 12월 => Based on the 2024 YouTube API Terms · Last updated December 2026
본 서비스의 분석 결과는 AI 기반 … => Results from the Service are <0>AI-based estimates</0>. Using them to verify facts, make legal judgments or make investment decisions is your own responsibility.
제1조 서비스의 한계 => Article 1. Limits of the Service
감정 분석 결과는 알고리즘에 … => Emotion analysis results are algorithm-based estimates, and 100% accuracy is not guaranteed.
YouTube의 API 정책 변경·… => The Service may be interrupted by external factors such as changes to YouTube's API policies or server failures, and no compensation is provided.
수집 가능한 댓글은 … => The comments that can be collected may be limited by the YouTube API (sort order, comment filtering and so on).
제2조 손해 배상 책임 제한 => Article 2. Limitation of liability
운영자는 서비스 이용으로 … => To the maximum extent permitted by law, the operator is not liable for <0>direct, indirect or incidental damage</0> arising from use of the Service. Damage caused by <1>the operator's intent or gross negligence</1> is excluded from this clause.
사용자가 제공한 API KEY는 … => API keys you provide are exchanged for a session token immediately and are not stored in plain text. You bear any damage caused by your own carelessness (sharing, leaking and so on). The operator is responsible for key leaks attributable to the operator.
서비스를 통해 얻은 … => The operator is not liable for damage resulting from decisions based on results obtained through the Service.
제3조 분석 결과의 활용 => Article 3. Use of results
본 서비스의 분석 결과는 참고용 … => Results from the Service are provided for reference only. Do not use them as the sole basis for important matters such as press reports, legal disputes or business decisions.
제4조 YouTube 콘텐츠 관련 => Article 4. YouTube content
본 서비스를 통해 표시되는 … => Copyright in the YouTube comments and video information shown in the Service belongs to the original authors. The Service processes them only for analysis and does not encourage copying or distribution.
제5조 정보 비저장 확인 => Article 5. Confirmation that data is not stored
본 서비스는 다음 사항을 … => <0>The Service expressly guarantees the following:</0><1/> · YouTube comment data used for analysis is not stored on the server.<2/> · We do not ask for account details such as your name or email, and we do not sell any data.<3/> · API keys are exchanged for a session token immediately and are not stored in plain text.<4/> · Analysis history exists only in your device's browser and cannot be viewed from the server.<5/> · The Service does not access your YouTube account information.
서비스에 접속하거나 계속 이용하는 … => By accessing or continuing to use the Service, you are deemed to have agreed to these terms and the privacy policy. This English version is provided for convenience. If it differs from the Korean version, the Korean version prevails.<0/> Contact: <1/>
오늘 무료 횟수(5회)를 모두 사용했어요. 내일 자정에 초기화돼요. => You've used all 5 free analyses today. They reset at midnight KST.
😢 오늘의 무료 횟수(5회)를 모두 사용했습니다. 내일 자정에 초기화되거나 API KEY로 계속해 주세요. => 😢 You've used all 5 free analyses today. Wait until midnight KST or continue with your own API keys.
내 키로 무제한 이용하기 => Use my own keys without limits
4자리 코드를 모두 입력해주세요. => Please enter all 4 digits.
확인 중... => Checking...
❌ 코드가 올바르지 않습니다. => ❌ Incorrect code.
✓ 인증되었습니다. => ✓ Verified.
⚠️ 네트워크 오류가 발생했습니다. => ⚠️ Network error.
게스트 서비스가 일시적으로 사용 불가합니다. => Guest mode is temporarily unavailable.
잠시 후 다시 시도해주세요. => Please try again shortly.
키 로딩 중... => Loading keys...
YouTube 키를 입력해 주세요. => Please enter your YouTube key.
AI 키를 입력해 주세요. => Please enter your AI key.
두 키를 확인하는 중... => Checking both keys...
확인하지 못했어요. 잠시 후 다시 시도해 주세요. => We couldn't check the keys. Please try again shortly.
두 키 모두 확인했어요. => Both keys work.
네트워크 오류가 발생했어요. 다시 시도해 주세요. => Network error. Please try again.
좋아요 없음 => No likes
댓글당 평균 좋아요 => Avg. likes per comment
좋아요 있는 댓글 => Comments with likes
긍정 댓글 좋아요 => Likes on positive comments
부정 댓글 최다 좋아요 => Most likes on a negative comment
평균 댓글 길이 => Avg. comment length
긍정 비율 => Positive share
부정 비율 => Negative share
중립 비율 => Neutral share
좋아요 반응률 => Share with likes
총 좋아요 => Total likes
해당 단어가 포함된 댓글이 없습니다. => No comments contain this word.
AI 강도 데이터가 없어요. 영상을 다시 분석하면 표시됩니다. => No strength data. Analyze the video again to see it.
강한 부정 => Strongly negative
약한 부정 => Mildly negative
약한 긍정 => Mildly positive
강한 긍정 => Strongly positive
긍정 댓글의 => 
가 강한 긍정 · 부정 댓글의 =>  of positive comments are strongly positive ·
가 강한 긍정 · 부정 댓글 없음 =>  of positive comments are strongly positive · No negative comments
긍정 댓글 없음 · 부정 댓글의 => No positive comments ·
긍정 댓글 없음 · 부정 댓글 없음 => No positive or negative comments
가 강한 부정 =>  of negative comments are strongly negative
감정 키워드 없음 => No emotion keywords
총 수집 댓글 => Comments collected
최다 좋아요 => Most likes
최장 댓글 길이 => Longest comment
가장 활발한 시간대 => Busiest hour (KST)
댓글 활성 기간 => Active period
시간당 평균 댓글 => Avg. comments per hour
가장 활발한 시점 => Peak moment
최초 댓글 시점 => First comment
초기 집중도(1시간) => First-hour share
로그인이 만료되었습니다. 새로고침한 뒤 다시 로그인해주세요. => Your login has expired. Refresh the page and log in again.
로그인이 만료되었습니다. 새로고침한 뒤 다시 로그인해 주세요. => Your login has expired. Refresh the page and log in again.
세션이 만료되었습니다. 다시 로그인해주세요. => Your session has expired. Please log in again.
세션이 만료되었습니다. => Your session has expired.
댓글이 비활성화된 영상입니다. => Comments are turned off for this video.
영상을 찾을 수 없습니다. 주소를 확인해주세요. => Video not found. Please check the address.
오늘 사용할 수 있는 YouTube API 할당량을 모두 썼습니다. 한국 시간 오후 4~5시쯤 초기화됩니다. => Today's YouTube API quota is used up. It resets around 4–5 PM Korean time.
유튜브 연결이 불안정합니다. 잠시 후 다시 시도해주세요. => The connection to YouTube is unstable. Please try again shortly.
댓글을 찾을 수 없습니다. 댓글이 비활성화된 영상일 수 있습니다. => No comments found. Comments may be turned off for this video.
영상 주소가 올바르지 않습니다. => The video address is not valid.
서버 오류가 발생했습니다. => A server error occurred.
코드를 입력해주세요. => Please enter the code.
죄송합니다. 관리자에게 문의해주세요. => Sorry, please contact the administrator.
일시적인 오류입니다. 잠시 후 시도해주세요. => Temporary error. Please try again shortly.
AI 분석이 설정되지 않았습니다. => AI analysis is not configured.
AI API 연결 확인 중... => Checking the AI connection...
AI API 정상 연결 · AI 감정 분석 사용 중 => AI connected · AI emotion analysis on
AI API 연결 실패 · 기본(로컬) 분석으로 대체 => AI connection failed · Using basic (local) analysis
AI 분석 실패 · 기본(로컬) 분석 결과 표시 중 => AI analysis failed · Showing basic (local) results
AI가 요약하는 중… => AI is summarizing…
분노 => Anger
실망·서운함 => Disappointment
불안·걱정 => Worry
경멸·조롱 => Contempt
혐오·비난 => Disgust
동정·응원 => Support
기대·호감 => Affection
유머·밈 => Humor
AI 솔루션 생성 중… => AI is writing the plan…
감정 진단 => Emotion diagnosis
콘텐츠 대응 => Content actions
댓글 응답 예시 => Example replies
복사 => Copy
복사됨 => Copied
피해야 할 대응 => What to avoid
솔루션을 불러오지 못했어요. 잠시 후 다시 분석해 주세요. => The plan couldn't be loaded. Please analyze again shortly.
영상 정보 가져오는 중... => Getting video information...
감정 분석 결과 반영 중... => Applying the results...
시각화 구성 중... => Building the charts...
완료 => Done
제목 없음 => Untitled
분석 중 오류가 발생했습니다. => Something went wrong during the analysis.
YouTube URL을 입력해주세요. => Please enter a YouTube URL.
올바른 YouTube URL 또는 11자리 영상 ID를 입력해주세요. => Please enter a valid YouTube URL or an 11-character video ID.
분석 기간 => Period
수집 순서 기준  ·  총 => In order collected · Total
댓글을 => comments in
으로 분석 => 
인기 시점 => Surges
긍정이 부정을 앞질렀어요 => Positive overtook negative
부정이 긍정을 앞질렀어요 => Negative overtook positive
긍정·부정 격차가 좁아지고 있어요 => The gap between positive and negative is narrowing
긍정·부정 격차가 벌어지고 있어요 => The gap between positive and negative is widening
긍정이 갑자기 늘었어요 => Positive jumped
긍정이 갑자기 줄었어요 => Positive dropped
부정이 갑자기 늘었어요 => Negative jumped
부정이 갑자기 줄었어요 => Negative dropped
긍정 쏠림이 가장 컸어요 => Most positive period
부정 쏠림이 가장 컸어요 => Most negative period
최근 3개 구간 => Last 3 periods
클릭해서 댓글 보기 => Click to read comments
이 구간에는 키워드가 없어요 => No keywords in this period
이 구간 댓글 보기 => Read comments from this period
구간 댓글 => Comments
이 구간에 댓글이 없어요 => No comments in this period
상위 80개만 표시됩니다 => Showing the top 80 only
유튜브 댓글 여론 분석 보고서 => YouTube comment opinion report
분석 댓글 => Comments analyzed
작성일 => Date
분석 도구 => Tool
시간대별 댓글 흐름 => Comments over time
주요 키워드 => Top keywords
좋아요 상위 댓글 => Most-liked comments
AI 여론 대응 솔루션 => AI response plan
분석 방법 => Method
댓글은 YouTube Data API로 수집했고, 감정(긍정·부정·중립)과 강도는 AI 분류 결과입니다. => Comments were collected with the YouTube Data API. Emotion (positive, negative, neutral) and strength are AI classifications.
키워드는 조사·어미를 제거한 빈도 기준입니다. => Keywords are ranked by frequency after removing Korean particles and endings.
여론 유형 => Opinion type
권장 대응 톤 => Recommended tone
상황 진단 => Situation
분석 기록을 모두 삭제할까요? => Delete all history?
방금 => Just now
긍정 우세 => Mostly positive
부정 우세 => Mostly negative
중립 우세 => Mostly neutral
비교할 영상 => Video to compare
두 영상에 모두 댓글을 단 사람을 찾아, 반응이 어떻게 달라졌는지 보여 드려요. => We find people who commented on both videos and show how their reaction changed.
비교할 영상의 YouTube 주소 => YouTube address of the video to compare
YouTube 주소 => YouTube address
비교 영상에서 모을 댓글 수 => Comments to collect from the comparison video
코어 팬 찾기 => Find core fans
대시보드에서 영상을 먼저 분석해 주세요. => Please analyze a video on the Dashboard first.
비교 영상 댓글 수 => Comparison comments
비교할 영상의 YouTube 주소를 확인해 주세요. => Please check the YouTube address of the video to compare.
서로 다른 영상 두 개를 넣어 주세요. => Please use two different videos.
대시보드에서 분석이 진행 중이에요. 끝난 뒤 다시 눌러 주세요. => An analysis is running on the Dashboard. Try again when it's done.
영상 정보를 가져오는 중 => Getting video information
비교하지 못했어요. 잠시 후 다시 시도해 주세요. => The comparison failed. Please try again shortly.
코어 팬의 반응이 원본 영상에서 비교 영상으로 어떻게 옮겨 갔는지 => How core fans' reactions moved from the original video to the comparison video
원본 영상 => Original
비교 영상 => Comparison
겹치는 댓글 작성자를 찾지 못했어요 => No one commented on both videos
모으는 댓글 수를 늘리거나, 같은 채널의 영상이나 올린 날짜가 가까운 영상으로 비교해 보세요. => Collect more comments, or compare videos from the same channel or with close upload dates.
같은 채널의 영상이나 올린 날짜가 가까운 영상으로 비교해 보세요. => Try videos from the same channel or with close upload dates.
인원이 적어 참고용으로 봐 주세요. => This is a small group, so treat it as a rough guide.
원본 영상보다 비교 영상에서 반응이 더 좋아요. => Reactions are better on the comparison video than on the original.
원본 영상보다 비교 영상에서 반응이 더 나빠요. => Reactions are worse on the comparison video than on the original.
두 영상의 반응이 비슷해요. => Reactions to the two videos are similar.
두 영상에 공통으로 댓글을 단 코어 팬은 => Core fans who commented on both videos:
이고, 전체 댓글을 기준으로 보면 => . Estimated across all comments:
으로 예상돼요. => .
이에요. => .
AI 요약 => AI summary
코어 팬 => Core fans
댓글이 겹친 코어 팬 => Core fans found
명 => 
약 => ~
모은 댓글에서 실제로 확인한 인원이에요. => People actually found in the collected comments.
두 영상의 모든 댓글에서 실제로 확인한 인원이에요. => People actually found in all comments on both videos.
전체 코어 팬 => All core fans
모으지 않은 댓글까지 넓혀 계산한 추정치예요. => An estimate that extends to comments we didn't collect.
확인된 인원이 적어 참고용으로 봐 주세요. => Few people were found, so treat it as a rough guide.
모은 댓글만으로는 믿을 만한 추정치를 내기 어려워 표시하지 않았어요. 댓글 수를 늘리면 나올 수 있어요. => The collected comments aren't enough for a reliable estimate, so we don't show one. Collecting more may help.
여기만 => Only here
두 영상 모두에 댓글을 단 가운데 사람들을 코어 팬이라고 봤어요. => We count the people in the middle, who commented on both videos, as core fans.
코어 팬 반응 변화 => How core fans' reactions changed
꾸준한 팬 => Steady fans
긍정 유지 => Stayed positive
비교 영상을 더 좋아한 팬 => Prefer the comparison video
호감이 커진 팬 => Warming up
비교 영상에 더 긍정적 => More positive on the comparison
지켜보는 팬 => Watching
중립 유지 => Stayed neutral
원본 영상을 더 좋아한 팬 => Prefer the original video
마음이 식은 팬 => Cooling off
비교 영상에 더 부정적 => More negative on the comparison
비판적인 팬 => Critical fans
부정 유지 => Stayed negative
코어 팬 유형 => Core fan types
유형 => Type
사람 수 => People
비중 => Share
평균 좋아요 => Avg. likes
평균 좋아요는 비교 영상 댓글 하나가 받은 좋아요예요. => Average likes per comment on the comparison video.
일반 => Others
세부 감정 변화 => Change by emotion
변화 => Change
자료 없음 => No data
각 감정을 드러낸 사람의 비율이에요. => Share of people who showed each emotion.
코어 팬 댓글 변화 => How core fans' comments changed
긍/부정 감정 비교 => Positive / negative comparison
일반은 두 영상 중 한 곳에만 댓글을 남긴 사람이에요. => "Others" are people who commented on only one of the two videos.
해당하는 키워드가 없어요. => No matching keywords.
코어 팬 키워드 변화 => How core fans' keywords changed
늘어난 키워드 => Rising keywords
줄어든 키워드 => Falling keywords
코어 팬은 두 영상에 모두 댓글을 남긴 사람이에요. => Core fans are people who commented on both videos.
반응과 감정은 모은 댓글을 기준으로 보여줘요. => Reactions and emotions are based on the collected comments.
작성자 정보는 저장하지 않아요. => We don't store who wrote the comments.
AI에 연결하지 못해 기본 분석으로 판정했어요. => The AI wasn't available, so basic analysis was used.
긍정 변화 => More positive
부정 변화 => More negative
유지 => No change
AI 요약을 불러오지 못했어요. => The AI summary couldn't be loaded.
수집 중 => Collecting
재생/일시정지 => Play/pause
처음부터 => Start over
확대 => Zoom in
축소 => Zoom out
원래 크기 => Reset zoom
신뢰수준 95%, 허용오차 ±5%, 감정 층화 => 95% confidence, ±5% margin, stratified by emotion
AI 요청이 잠시 몰렸어요. 조금 뒤 다시 시도해 주세요. => The AI is busy right now. Please try again in a moment.
AI 키가 올바르지 않거나 삭제됐어요. => This AI key is invalid or has been deleted.
AI 키를 확인하지 못했어요. 잠시 후 다시 시도해 주세요. => We couldn't check the AI key. Please try again shortly.
AI 키의 사용 한도에 걸렸어요. OpenRouter에서 한도를 확인해 주세요. => This AI key has hit its limit. Check the limit at OpenRouter.
AI 키의 크레딧이 부족해요. OpenRouter에서 충전해 주세요. => This AI key is out of credit. Add credit at OpenRouter.
AIzaSy로 시작하는 39자리 키인지 확인해 주세요. => Check that the key starts with AIzaSy and has 39 characters.
YouTube 키를 확인하지 못했어요. 잠시 후 다시 시도해 주세요. => We couldn't check the YouTube key. Please try again shortly.
sk-or-v1- 로 시작하는 OpenRouter 키인지 확인해 주세요. => Check that this is an OpenRouter key starting with sk-or-v1-.
사용할 수 없는 YouTube 키예요. 다시 복사해 주세요. => This YouTube key doesn't work. Please copy it again.
요청이 너무 많아요. 잠시 후 다시 시도해 주세요. => Too many requests. Please try again shortly.
이 키로 YouTube Data API v3를 쓸 수 없어요. API가 켜져 있는지, 키 제한에 포함됐는지 확인해 주세요. => This key can't use YouTube Data API v3. Check that the API is enabled and included in the key's restrictions.
이 키의 오늘 할당량을 다 썼어요. 내일 다시 시도해 주세요. => This key's quota for today is used up. Please try again tomorrow.
AI 요약 요청 실패 => AI summary request failed
`;
const MON='Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' '),mon=m=>MON[+m-1]||m,U={분:'min',시간:'h',일:'d'};
const pl=(n,w)=>`${n} ${w}${n==='1'?'':'s'}`;
const N='([\\d,.]+)',R=(p,f)=>[new RegExp('^'+p.replace(/#/g,N)+'$'),f];
const RULES=[
R('(\\d{4})년 (\\d+)월 (\\d+)일',(y,m,d)=>`${mon(m)} ${+d}, ${y}`),
R('(\\d{4})년 (\\d+)월',(y,m)=>`${mon(m)} ${y}`),
R('(\\d+)월 (\\d+)일',(m,d)=>`${mon(m)} ${+d}`),
R('(.*?)오(전|후) (\\d+:\\d+)(경?)',(p,a,t,g)=>`${g?'~':''}${p.replace(/^(\d{4})\. (\d+)\. (\d+)\. $/,(_,y,m,d)=>`${mon(m)} ${+d}, ${y}, `)}${t} ${a==='전'?'AM':'PM'}`),
R('(\\d+)시',h=>h.padStart(2,'0')+':00'),
R('(.+)경',t=>'~'+t),
R('#만',n=>(parseFloat(n)*10).toFixed(1).replace('.0','')+'K'),R('#천',n=>n+'K'),
R('(\\d+)분 (\\d+)초',(m,s)=>`${m}m ${s}s`),R('([\\d.]+)초',s=>s+'s'),R('(\\d{1,2}시|[\\d.]+) (분석 횟수|방문|오류) #',(x,k,n)=>`${T(x)} ${T(k)} ${n}`),R('#시간 (\\d+)분',(h,m)=>`${h}h ${m}m`),R('#일 (\\d+)시간',(d,h)=>`${d}d ${h}h`),R('#분',n=>pl(n,'min').replace('mins','min')),
R('#시간',n=>pl(n,'hour')),R('#일',n=>pl(n,'day')),R('#개월',n=>pl(n,'month')),R('#년',n=>pl(n,'year')),
R('#(분|시간|일) 전',(n,u)=>`${n}${U[u]} ago`.replace('min',' min')),R('#달 전',n=>pl(n,'month')+' ago'),
R('/ 5회',()=>'/ 5'),R('#회 남음',n=>n+' left'),R('#회',n=>n+'×'),
R('#개/h',n=>n+'/h'),R('#자',n=>n+' chars'),R('#개',n=>n),R('#명',n=>n),R('약 #명',n=>'about '+n),
R('#명 \\((\\d+)%\\)',(n,p)=>`${n} (${p}%)`),R('#명 / #명',(a,b)=>`${a} / ${b}`),
R('(\\S+) → (\\S+)명',(a,b)=>`${a} → ${b}`),R('원본 #명 → 비교 #명',(a,b)=>`Original ${a} → Comparison ${b}`),
R('(긍정|부정|중립) → (긍정|부정|중립)',(a,b)=>`${T(a)} → ${T(b)}`),
R('#개 구간',n=>n+' periods'),R('구간 (\\d+)',n=>'Period '+n),R('#개 댓글',n=>pl(n,'comment')),R('총 #개 댓글',n=>pl(n,'comment')),
R('(긍정|부정|중립) ([\\d,.]+%?)',(s,v)=>`${T(s)} ${v}`),
R('긍정 #% / 부정 #%',(a,b)=>`Positive ${a}% / Negative ${b}%`),
R('긍 #%',v=>`Pos ${v}%`),R('부 #%',v=>`Neg ${v}%`),R('중 #%',v=>`Neu ${v}%`),
R('(긍정|부정|중립) 댓글',s=>T(s)+' comments'),
R('좋아요 #개',n=>pl(n,'like')),
R("'(.+)' 포함 댓글 #개",(w,n)=>`${pl(n,'comment')} with '${w}'`),
R('… 외 #개 더',n=>`… and ${n} more`),R('더 보기 \\(#개 남음\\)',n=>`Show more (${n} left)`),
R('이 영상에 대한 전반적인 여론은 긍정적입니다\\.',()=>'Opinion about this video is positive overall.'),
R('이 영상에 대한 전반적인 여론은 부정적입니다\\.',()=>'Opinion about this video is negative overall.'),
R('댓글의 #%가 긍정 반응을 보이며, 시청자들의 호응이 높습니다\\.',n=>`${n}% of comments are positive, and viewers are responding well.`),
R('댓글의 #%가 부정 의견으로, 비판적인 반응이 두드러집니다\\.',n=>`${n}% of comments are negative, and criticism stands out.`),
R('이 영상은 전반적으로 긍정적인 평가를 받고 있습니다\\.',()=>'This video is received positively overall.'),
R('이 영상은 전반적으로 부정적인 평가를 받고 있습니다\\.',()=>'This video is received negatively overall.'),
R('긍정 #%, 부정 #%로, 긍정 반응이 우세합니다\\.',(a,b)=>`Positive ${a}%, negative ${b}%: positive reactions lead.`),
R('긍정 #%, 부정 #%로, 비판적 의견이 다소 우세합니다\\.',(a,b)=>`Positive ${a}%, negative ${b}%: critical opinions lead slightly.`),
R('이 영상에 대한 여론은 엇갈립니다\\.',()=>'Opinion about this video is divided.'),
R('긍정 #%, 부정 #%, 중립 #%로 다양한 시각이 공존합니다\\.',(a,b,c)=>`Positive ${a}%, negative ${b}%, neutral ${c}%: views vary.`),
R("주로 (.+) 등의 키워드가 자주 등장합니다\\.",k=>`Frequent keywords include ${k}.`),
R('AI가 강도를 판정한 댓글 #개 기준(?: \\(전체 #개 중\\))?',(n,m)=>`Based on ${n} comments rated by AI${m?` (of ${m})`:''}`),
R('댓글 하나가 전체 좋아요의 #%를 받았어요',n=>`One comment got ${n}% of all likes`),
R('첫 1시간에 댓글의 #%가 몰렸어요',n=>`${n}% of comments came in the first hour`),
R('초반이 아닌 이 무렵에 댓글의 #%가 몰렸어요',n=>`${n}% of comments came around this time, not at the start`),
R('하루 중 이 시간대에 댓글의 #%가 달렸어요',n=>`${n}% of comments were written at this hour`),
R('#행',n=>pl(n,'row')),R('#개 객체',n=>pl(n,'object')),
R('YouTube API 권한 오류입니다: (.+)',m=>'YouTube API permission error: '+m),
R('유튜브가 요청을 처리하지 못했습니다: (.+)',m=>"YouTube couldn't process the request: "+m),
R('코드가 올바르지 않습니다\\. (\\d+)번 더 틀리면 1시간 동안 로그인할 수 없어요\\.',n=>`Incorrect code. After ${n} more wrong ${n==='1'?'try':'tries'} you'll be locked out for 1 hour.`),
R('코드를 여러 번 잘못 입력해 로그인이 잠겼어요\\. (\\d+)분 뒤에 다시 시도해 주세요\\.',n=>`Too many wrong codes, so login is locked. Try again in ${pl(n,'minute')}.`),
R('댓글 수집 중\\.\\.\\. #/#개',(a,b)=>`Collecting comments... ${a}/${b}`),
R('유튜브 응답 지연',()=>'YouTube is slow to respond'),R('다시 시도 중 \\((.+)\\)',n=>`Retrying (${n})`),R('(\\d+)/(\\d+)개',(a,b)=>`${a}/${b}`),
R('댓글 #개 중 #개까지만 수집해 분석했습니다\\.',(a,b)=>`Only ${b} of ${a} comments were collected and analyzed.`),
R('인기 댓글 #개 \\+ 최신 댓글 #개',(a,b)=>`${a} top + ${b} newest comments`),
R('#/#개 AI 판정',(a,b)=>`${a}/${b} rated by AI`),
R('#개 댓글 AI 분석 중\\.\\.\\.',n=>`AI is analyzing ${n} comments...`),
R('AI 감정 분석 중\\.\\.\\. \\((.+)\\)',n=>`AI emotion analysis... (${n})`),
R('(.+) 지금은 기본 분석으로 보여드려요\\.',m=>T(m)+' Showing basic analysis for now.'),
R('톤 · (.+)',t=>'Tone · '+t),R('근거 · (.+)',t=>'Basis · '+t),
R('표본 #개 / 전체 #개 댓글 \\(신뢰수준 95%, 허용오차 ±5%, 감정 비율 층화 추출\\)(.*)',(a,b,r)=>`Sample of ${a} from ${b} comments (95% confidence, ±5% margin, stratified by emotion)${/감정 비율은/.test(r)?' · Emotion shares are counted from the emotion the AI chose for every comment':''} · These are AI suggestions that apply research principles to these comments. Check the facts before you respond.`),
R('표본 #명 / 전체 #개 댓글',(a,b)=>`Sample of ${a} from ${b} comments`),
R('평균\\(#개\\)보다 댓글이 급증한 구간입니다\\.',n=>`Periods with far more comments than average (${n}).`),
R('최다 #개',n=>'Peak '+n),R('격차 (.+)',g=>'Gap '+g),
R('AI 솔루션은 전체 #개 댓글 중 #개 표본\\(.+\\)을 근거로 생성했습니다\\.',(a,b)=>`The AI response plan is based on a sample of ${b} from ${a} comments (95% confidence, ±5% margin, stratified by emotion).`),
R('Opinion 보고서 - (.+)',t=>'Opinion report - '+t),
R('비교 영상 댓글 수집 중\\.\\.\\. #/#개',(a,b)=>`Collecting comments on the comparison video... ${a}/${b}`),
R('코어 팬 #명을 찾았어요\\. AI가 반응을 읽는 중',n=>`Found ${pl(n,'core fan')}. AI is reading reactions`),
R('AI가 반응을 읽는 중',()=>'AI is reading reactions'),
R('댓글 #개 수집',n=>pl(n,'comment')+' collected'),
R('원본 영상에만 댓글을 단 사람 #명, 두 영상 모두에 단 코어 팬 #명, 비교 영상에만 단 사람 #명',(a,b,c)=>`${a} commented only on the original, ${b} core fans on both, ${c} only on the comparison`),
R('(긍정 변화|부정 변화|유지) #(?:명)?',(k,n)=>`${T(k)} ${n}`),
R('원본 영상을 나중에 다시 찾아와 남긴 댓글도 포함돼 있어요 \\(#명\\)',n=>`Includes comments from people who came back to the original later (${n})`),
R('‘(.+)’ 감정이 가장 크게 (늘었어요|줄었어요)\\.',(e,d)=>`${T(e)} ${d==='늘었어요'?'grew':'fell'} the most.`),
R('(원본 영상|비교 영상) (일반|코어 팬)',(a,b)=>`${T(a)} · ${T(b)}`),
R('(\\d\\.) (.+)',(n,t)=>{const x=lookup(t);return x==null?null:`${n} ${x}`;}),
];
const SKIP='#videoTitle,#videoChannel,#dotPopupTxt,#wcStage,.cb-t,.vs-txt,.kchip,.hl-word,.fi-word,.emo-w,.tl-txt,.cmt-t,.ts-kw-chip,.tkp-w,.tsbp-txt,.hp-item-title,.block-tag,.fd-wd>span,.fd-vid b,.sol-emo-q,.se-q,.rp-ch,.rp-kw th,.rp-top td:nth-child(2),mark,script,style,textarea,[data-noi18n]';
const KO=/[가-힣]/,norm=s=>s.replace(/\s+/g,' ').trim();
const DICT=new Map(),PRE=[],BLK=new Map(),BPRE=[];
TEXT.split('\n').forEach(l=>{const i=l.indexOf(' =>');if(i<0)return;const k=norm(l.slice(0,i)),r=l.slice(i+3),v=(/^  \S/.test(r)?' ':'')+r.trim(),b=/<\d/.test(v);
  if(k.endsWith('…')&&(b||k.length>9)&&!/중…$/.test(k))(b?BPRE:PRE).push([k.slice(0,-1).trim(),v]);else (b?BLK:DICT).set(k,v);});
const memo=new Map(),REV=new Map();
/* 문구 하나를 찾는다(나누지 않음) */
function atom(k){
  if(!KO.test(k))return k;
  if(DICT.has(k))return DICT.get(k);
  const p=PRE.find(x=>k.startsWith(x[0]));if(p)return p[1];
  for(const [re,f] of RULES){const m=k.match(re);if(m){const v=f(...m.slice(1));if(v!=null)return v;}}
  return null;
}
/* 여러 문장이 이어진 경우: 앞에서부터 아는 문장을 길게(최대 4문장) 떼어 낸다. 모르는 문장이 나오면 바로 포기하므로 긴 글도 느려지지 않는다 */
function sents(k){
  const v=atom(k);if(v!=null)return v;
  const a=k.split(/(?<=[.!?])\s+/),o=[];if(a.length<2)return null;
  for(let i=0;i<a.length;){let n=Math.min(4,a.length-i),h=null;for(;n>0&&(h=atom(a.slice(i,i+n).join(' ')))==null;)n--;if(h==null)return null;o.push(h);i+=n;}
  return o.join(' ');
}
function lookup(k){
  const v=sents(k);if(v!=null)return v;
  const e=k.match(/^(· |\+ ?)(.+)$/);if(e){const x=lookup(e[2]);return x==null?null:e[1]+x;}
  const z=k.match(/^(.+) ·$/);if(z){const x=lookup(z[1]);return x==null?null:x+' ·';}
  const a=k.split(' · ');if(a.length<2)return null;
  const b=[];for(const s of a){const x=sents(s);if(x==null)return null;b.push(x);}
  return b.join(' · ');
}
/* 앞뒤 공백은 그대로 둔다. 모르는 문구는 원문을 돌려준다 */
function T(s){
  s=String(s);if(!KO.test(s)||s.length>1500)return s;
  if(memo.has(s))return memo.get(s);
  const v=lookup(norm(s)),o=v==null?s:s.match(/^\s*/)[0]+v+s.match(/\s*$/)[0];
  if(memo.size>5000)memo.clear();
  memo.set(s,o);if(o!==s&&v)REV.set(norm(o),norm(s));return o;
}
let lang='ko';try{if(localStorage.getItem('opinion_lang')==='en')lang='en';}catch(e){}
const nodes=new Map(),attrs=new Map(),blocks=[],ATTR=['placeholder','title','aria-label','alt'];
const skip=n=>{const e=n.nodeType===1?n:n.parentElement;return !e||e.closest(SKIP)||(e.matches('.fd-cmt'));};
function doText(n){const s=n.data;if(!KO.test(s)||skip(n))return;const v=T(s);if(v!==s){nodes.set(n,[s,v]);n.data=v;}}
function doAttr(e,a){const s=e.getAttribute(a);if(!s||!KO.test(s)||e.closest('[data-noi18n]'))return;const v=T(s);if(v!==s){let m=attrs.get(e);if(!m)attrs.set(e,m={});m[a]=[s,v];e.setAttribute(a,v);}}
function walk(root){
  if(root.nodeType===3)return doText(root);
  if(root.nodeType!==1)return;
  const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),l=[];while(w.nextNode())l.push(w.currentNode);l.forEach(doText);
  [root,...root.querySelectorAll('[placeholder],[title],[aria-label],[alt]')].forEach(e=>ATTR.forEach(a=>doAttr(e,a)));
}
/* 태그가 섞인 문장은 어순이 달라서 통째로 바꾼다. 원래 노드는 보관했다가 한국어로 돌아올 때 되돌린다 */
function doBlocks(){
  document.body.querySelectorAll('p,li,div,span,h2').forEach(e=>{
    if(!e.children.length||e.children.length>12||e.closest('svg'))return;
    if(![...e.children].every(c=>/^(STRONG|B|EM|I|A|BR|SPAN|CODE)$/.test(c.tagName)))return;
    if(![...e.childNodes].some(c=>c.nodeType===3&&c.data.trim()))return;
    const k=norm(e.textContent);if(!KO.test(k))return;
    const p=BLK.get(k)||(BPRE.find(x=>k.startsWith(x[0]))||[])[1];if(!p)return;
    const kids=[...e.children],f=document.createDocumentFragment();
    p.split(/(<\d>.*?<\/\d>|<\d\/>)/).forEach(s=>{const m=s.match(/^<(\d)(\/)?>(.*?)(?:<\/\d>)?$/);
      if(!m){if(s)f.append(s);return;}
      const c=kids[m[1]];if(!c)return;const d=c.cloneNode(!!m[2]);if(!m[2])d.textContent=m[3];f.append(d);});
    blocks.push([e,[...e.childNodes]]);e.replaceChildren(f);
  });
}
const OPT={subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:ATTR};
const mo=new MutationObserver(ms=>{
  for(const m of ms){if(m.type==='childList')m.addedNodes.forEach(walk);else if(m.type==='attributes')doAttr(m.target,m.attributeName);else doText(m.target);}
  mo.takeRecords();
  if(nodes.size>4000)for(const n of nodes.keys())if(!n.isConnected)nodes.delete(n);
  if(attrs.size>2000)for(const e of attrs.keys())if(!e.isConnected)attrs.delete(e);
});
let title='';
function apply(){
  mo.disconnect();document.documentElement.lang=lang;
  if(lang==='en'){title=document.title;document.title=T(title);doBlocks();walk(document.body);mo.observe(document.body,OPT);}
  else{
    if(title)document.title=title;
    const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT),l=[];while(w.nextNode())l.push(w.currentNode);
    l.forEach(n=>{const r=nodes.get(n);if(r){if(n.data===r[1])n.data=r[0];}else if(!KO.test(n.data)&&!skip(n)){const k=REV.get(norm(n.data));if(k&&/[a-z]{2}/i.test(n.data))n.data=n.data.replace(n.data.trim(),()=>k);}});
    blocks.splice(0).reverse().forEach(([e,c])=>e.replaceChildren(...c));
    attrs.forEach((m,e)=>{for(const a in m)if(e.getAttribute(a)===m[a][1])e.setAttribute(a,m[a][0]);});
    nodes.clear();attrs.clear();
  }
  document.querySelectorAll('[data-lang]').forEach(b=>{b.classList.toggle('on',b.dataset.lang===lang);b.setAttribute('aria-pressed',b.dataset.lang===lang);});
  document.querySelectorAll('canvas').forEach(c=>c._redraw&&c._redraw());
}
window.LANG=()=>lang;
window.T=s=>lang==='en'?T(s):s;
window.setLang=l=>{l=l==='en'?'en':'ko';if(l===lang)return;lang=l;try{localStorage.setItem('opinion_lang',l);}catch(e){}apply();};
/* 그래프 글자와 확인 창 */
const C=CanvasRenderingContext2D.prototype;['fillText','measureText'].forEach(k=>{const f=C[k];C[k]=function(s,...a){return f.call(this,lang==='en'?T(s):s,...a);};});
const cf=window.confirm;window.confirm=m=>cf.call(window,window.T(m));
if(lang==='en'){const st=document.createElement('style');st.textContent='body{visibility:hidden}';document.head.append(st);
  addEventListener('DOMContentLoaded',()=>{try{apply();}finally{st.remove();}});}
else addEventListener('DOMContentLoaded',apply);
window._i18n={T,lookup};
})();
