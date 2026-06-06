# 실습 프로젝트 제출 요약

## 프로젝트 개요

본 프로젝트는 강의자료 7장의 NFTMarketplace 예제를 기반으로 ERC-20 토큰, ERC-721 NFT, Marketplace 컨트랙트를 함께 사용하는 실습 앱이다. ERC-20 토큰은 NFT 구매 결제 수단으로 사용하고, ERC-721 NFT는 거래 대상 자산으로 사용하며, Marketplace 컨트랙트는 판매 등록, 구매, 수수료 처리, 가격 변경을 담당한다.

## 추가 구현 기능

### 1. ERC-20 토큰: 테스트 토큰 받기

`MyToken.sol`에 `claimTokens()` 함수를 추가하였다. 사용자는 앱에서 `테스트 토큰 받기` 버튼을 눌러 실습용 ERC-20 토큰을 받을 수 있다. `claimed` mapping을 사용하여 한 주소가 중복으로 수령하지 못하도록 하였고, 수령 시 `TokensClaimed` 이벤트가 발생하도록 구현하였다.

### 2. ERC-721 NFT: NFT 등급 저장

`MyNFT.sol`에 NFT 등급 정보를 저장하는 기능을 추가하였다. NFT 민팅 시 metadata URI와 함께 `Common`, `Rare`, `Legendary` 같은 등급을 입력할 수 있으며, `getTokenRarity(tokenId)` 함수로 등급을 조회할 수 있다. 앱에서는 NFT 카드에 해당 등급을 표시한다.

### 3. Marketplace: 판매 가격 변경

`MyNFTMarketplace.sol`에 `updateListingPrice(tokenId, newPrice)` 함수를 추가하였다. 판매 등록된 NFT의 판매자만 가격을 변경할 수 있으며, 새 가격은 0보다 커야 한다. 가격이 변경되면 `ListingPriceUpdated` 이벤트가 발생하고, 앱은 이벤트를 감지하여 판매 목록을 갱신한다.

## 앱 구현 내용

- 지갑 연결 및 연결 해제
- Sepolia 네트워크 확인
- ERC-20 잔액 조회
- ERC-20 테스트 토큰 수령
- Pinata IPFS 이미지 업로드
- metadata JSON 자동 생성 및 업로드
- metadata URI 자동 입력
- NFT 민팅 및 등급 저장
- NFT 카드 이미지 표시
- 전체 NFT 목록 조회
- NFT 판매 등록
- ERC-20 approve 후 NFT 구매
- 판매자 전용 가격 변경
- 판매자 전용 판매 취소
- wagmi 이벤트 감지를 통한 화면 갱신

## Pinata IPFS 연동

실제 사진 NFT를 만들기 위해 `/api/pinata` 라우트를 추가하였다. 사용자가 이미지 파일, NFT 이름, 설명, 외부 링크, 등급을 입력하고 `Pinata 업로드`를 누르면 서버 라우트가 사진 파일을 Pinata에 업로드한다. 이후 이미지 URI를 포함한 metadata JSON을 다시 Pinata에 업로드하고, 반환된 metadata URI를 NFT 민팅 입력칸에 자동으로 넣는다.

NFT 카드에서는 `tokenURI`의 metadata JSON을 읽고 `image` 값을 이용해 실제 이미지를 표시한다. 이미지 로딩 안정성을 위해 Pinata gateway를 우선 사용하고, 실패 시 `ipfs.io`, `cloudflare-ipfs`, `dweb.link` 순서로 fallback하도록 구현하였다.

## 테스트한 내용

- `npm run build` 성공
- `npm run lint` 성공
- 로컬 개발 서버 `http://localhost:3001` 정상 로드 확인
- 브라우저 콘솔 에러 없음
- Pinata metadata CID와 image CID 정상 응답 확인

## 제출 시 추가로 채울 내용

- GitHub 저장소 주소:
- 배포한 웹서비스 주소:
- 배포한 ERC-20 컨트랙트 주소:
- 배포한 ERC-721 컨트랙트 주소:
- 배포한 Marketplace 컨트랙트 주소:
- Pinata 설정 여부:
- 주요 화면 캡처:
