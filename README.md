# 이제 좀 끊자

술, 담배, 게임을 화면에서만 하고 버리는 웹앱. 폴더 이름은 처음 이름인 `last-puff` 그대로입니다.

- 실행: `index.html`을 더블클릭하거나 `node serve.js` 후 http://localhost:5190
- 조작: 화면 아무 곳이나 꾹 누르고 떼기(키보드는 스페이스바)
- 문구, 가격, 잔 수, 스킨, 히든 조건: `js/data.js`
- 서버와 빌드 없음. 기록은 브라우저 localStorage에만 저장됩니다.

| 파일 | 역할 |
|---|---|
| `css/neighbors.css` | 이걸참아?, 루트토리, 링잇, 갈사람 배너(PC는 본 화면을 줄여 왼쪽 열에, 휴대폰은 위쪽 띠). 문구와 링크는 `index.html`의 `#nb` |
| `js/app.js` | 탭, 버튼, 버리기 연출, 고르기 창, 영수증 |
| `js/modes.js` | 담배, 술, 게임 각각의 놀이 |
| `js/items.js` | 담배, 병, 잔, 뽑기 기계, 쓰레기통 그림 |
| `js/places.js` | 장소 배경 |
| `js/smoke.js` | 연기 입자 |
| `js/audio.js` | 효과음과 환경음(WebAudio) |
| `js/card.js` | 인증 카드 이미지 |
| `js/store.js` | 기록 저장과 합계 |
