# NFT Marketplace Final Project

블록체인기술및응용 7장 NFTMarketplace 예제를 확장한 실습 프로젝트입니다.

## 구현 범위

이 프로젝트는 세 가지 컨트랙트를 함께 사용합니다.

- `MyToken.sol`: ERC-20 결제 토큰
- `MyNFT.sol`: ERC-721 NFT
- `MyNFTMarketplace.sol`: NFT 판매 등록, 구매, 수수료 처리

## 추가 기능

### 1. ERC-20 토큰 추가 기능

`MyToken.sol`에 `claimTokens()` 함수를 추가했습니다.

- 사용자는 테스트용 토큰을 1회 받을 수 있습니다.
- `claimed` mapping으로 중복 수령을 막습니다.
- `TokensClaimed` 이벤트를 발생시킵니다.

### 2. ERC-721 NFT 추가 기능

`MyNFT.sol`에 NFT 등급 저장 기능을 추가했습니다.

- 민팅 시 `rarity` 값을 함께 저장합니다.
- `getTokenRarity(tokenId)`로 등급을 조회할 수 있습니다.
- 앱에서는 NFT 카드에 `Common`, `Rare`, `Legendary` 등급을 표시합니다.

### 3. Marketplace 추가 기능

`MyNFTMarketplace.sol`에 판매 가격 변경 기능을 추가했습니다.

- 판매자만 `updateListingPrice(tokenId, newPrice)`를 호출할 수 있습니다.
- 가격은 0보다 커야 합니다.
- `ListingPriceUpdated` 이벤트를 발생시킵니다.

## 실행 방법

```bash
npm install
npm run dev
```

브라우저에서 `http://localhost:3000`을 엽니다.

## 사용자가 직접 해야 하는 설정

배포는 직접 진행해야 합니다.

1. `contracts/MyToken.sol` 배포
   - 생성자 예시: `1000000 * 10 ** 18`

2. `contracts/MyNFT.sol` 배포

3. `contracts/MyNFTMarketplace.sol` 배포
   - `tokenAddress`: 배포한 `MyToken` 주소
   - `nftAddress`: 배포한 `MyNFT` 주소
   - `initialFeeRecipient`: 수수료를 받을 주소
   - `initialFeePercentage`: 예시 `100`은 1%

4. `.env.local.example`을 복사해서 `.env.local` 생성

```bash
NEXT_PUBLIC_SEPOLIA_RPC_URL=사용할_RPC_URL
NEXT_PUBLIC_TOKEN_ADDRESS=배포한_MyToken_주소
NEXT_PUBLIC_NFT_ADDRESS=배포한_MyNFT_주소
NEXT_PUBLIC_MARKETPLACE_ADDRESS=배포한_Marketplace_주소
```

5. 개발 서버 재시작

```bash
npm run dev
```

## 앱 기능

- 지갑 연결
- Sepolia 네트워크 확인
- ERC-20 잔액 조회
- 테스트 토큰 받기
- NFT 민팅
- NFT 등급 저장 및 표시
- NFT 판매 등록
- 구매 전 ERC-20 approve
- NFT 구매
- 판매자 전용 가격 변경
- 판매자 전용 판매 취소
- wagmi 이벤트 감지를 통한 목록 갱신

## 요약 문장

이번 실습 프로젝트는 7장의 NFTMarketplace 예제를 기반으로 ERC-20 토큰, ERC-721 NFT, Marketplace 컨트랙트를 함께 사용하는 구조로 구현하였다. ERC-20 컨트랙트에는 테스트 토큰을 받을 수 있는 faucet 기능을 추가했고, ERC-721 컨트랙트에는 NFT 등급 정보를 저장하는 기능을 추가하였다. Marketplace 컨트랙트에는 판매자가 등록된 NFT의 가격을 변경할 수 있는 기능을 추가하였다.

프론트엔드 앱에서는 wagmi를 사용하여 지갑 연결, 컨트랙트 함수 호출, 트랜잭션 대기, 이벤트 감지를 처리하였다. 사용자는 테스트 토큰을 받은 뒤 NFT를 민팅하고, NFT를 판매 등록하거나 구매할 수 있다. 판매자는 자신이 등록한 NFT의 가격을 수정할 수 있으며, 구매자는 ERC-20 approve 이후 NFT를 구매할 수 있다.
