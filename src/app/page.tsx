"use client";

import {
  BadgeDollarSign,
  CheckCircle2,
  Coins,
  Gem,
  Loader2,
  Pencil,
  Plug,
  RefreshCw,
  ShieldCheck,
  ShoppingCart,
  Tag,
  Wallet,
  XCircle,
} from "lucide-react";
import {
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import {
  useAccount,
  useChainId,
  useConnect,
  useDisconnect,
  useReadContract,
  useReadContracts,
  useSwitchChain,
  useWaitForTransactionReceipt,
  useWatchContractEvent,
  useWriteContract,
} from "wagmi";
import { sepolia } from "wagmi/chains";
import { formatUnits, parseUnits, type Address } from "viem";
import {
  contractsConfigured,
  marketplaceABI,
  marketplaceAddress,
  nftABI,
  nftAddress,
  tokenABI,
  tokenAddress,
} from "./contracts";

type Listing = {
  price: bigint;
  seller: Address;
  isListed: boolean;
};

type NFTItem = {
  tokenId: bigint;
  owner: Address | null;
  tokenURI: string;
  rarity: string;
  listing: Listing;
};

type PinnedMetadata = {
  imageUri: string;
  imageGatewayUrl: string;
  metadataUri: string;
  metadataGatewayUrl: string;
};

const rarityOptions = ["Common", "Rare", "Legendary"];

function subscribeMounted() {
  return () => {};
}

function getClientSnapshot() {
  return true;
}

function getServerSnapshot() {
  return false;
}

function toGatewayUrls(uri: string) {
  if (!uri) return [];
  if (!uri.startsWith("ipfs://")) return [uri];

  const cid = uri.replace("ipfs://", "");
  return [
    `https://gateway.pinata.cloud/ipfs/${cid}`,
    `https://ipfs.io/ipfs/${cid}`,
    `https://cloudflare-ipfs.com/ipfs/${cid}`,
    `https://dweb.link/ipfs/${cid}`,
  ];
}

function looksLikeImage(uri: string) {
  return /\.(png|jpe?g|gif|webp|svg)(\?.*)?$/i.test(uri);
}

async function resolveNftImage(tokenURI: string) {
  if (!tokenURI) return [];

  const gatewayUri = toGatewayUrls(tokenURI)[0];

  if (looksLikeImage(gatewayUri)) {
    return toGatewayUrls(tokenURI);
  }

  const response = await fetch(gatewayUri);
  if (!response.ok) return [];

  const metadata = (await response.json()) as { image?: string };
  return metadata.image ? toGatewayUrls(metadata.image) : [];
}

function shortAddress(address?: string) {
  if (!address) return "-";
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

function formatToken(value?: bigint) {
  if (value === undefined) return "0";
  return Number(formatUnits(value, 18)).toLocaleString(undefined, {
    maximumFractionDigits: 4,
  });
}

function toTokenAmount(value: string) {
  return parseUnits(value && Number(value) > 0 ? value : "0", 18);
}

function SectionTitle({
  icon,
  title,
  description,
}: {
  icon: ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="mb-4 flex items-start justify-between gap-4">
      <div>
        <div className="mb-1 flex items-center gap-2 text-sm font-semibold uppercase text-emerald-700">
          {icon}
          {title}
        </div>
        <p className="text-sm text-zinc-600">{description}</p>
      </div>
    </div>
  );
}

function ActionButton({
  children,
  onClick,
  disabled,
  variant = "primary",
}: {
  children: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  variant?: "primary" | "secondary" | "danger";
}) {
  const styles = {
    primary: "bg-zinc-950 text-white hover:bg-zinc-800",
    secondary: "border border-zinc-300 bg-white text-zinc-900 hover:bg-zinc-100",
    danger: "bg-red-600 text-white hover:bg-red-500",
  };

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex h-10 items-center justify-center gap-2 rounded-md px-3 text-sm font-medium transition ${styles[variant]}`}
    >
      {children}
    </button>
  );
}

function NftImage({ tokenURI, tokenId }: { tokenURI: string; tokenId: bigint }) {
  const [imageState, setImageState] = useState({
    failed: false,
    imageUrls: [] as string[],
    tokenURI: "",
  });
  const [imageIndex, setImageIndex] = useState(0);

  useEffect(() => {
    let active = true;

    if (!tokenURI) return;

    void resolveNftImage(tokenURI)
      .then((url) => {
        if (active) {
          setImageState({
            failed: url.length === 0,
            imageUrls: url,
            tokenURI,
          });
          setImageIndex(0);
        }
      })
      .catch(() => {
        if (active) {
          setImageState({
            failed: true,
            imageUrls: [],
            tokenURI,
          });
        }
      });

    return () => {
      active = false;
    };
  }, [tokenURI]);

  const isCurrent = imageState.tokenURI === tokenURI;
  const imageUrls = isCurrent ? imageState.imageUrls : [];
  const imageUrl = imageUrls[imageIndex] ?? "";
  const failed = isCurrent ? imageState.failed : false;

  return (
    <div className="mt-4 aspect-[4/3] overflow-hidden rounded-md border border-zinc-300 bg-zinc-100">
      {imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={imageUrl}
          alt={`NFT ${tokenId.toString()}`}
          className="h-full w-full object-cover"
          onError={() => {
            if (imageIndex + 1 < imageUrls.length) {
              setImageIndex((current) => current + 1);
            } else {
              setImageState((current) => ({
                ...current,
                failed: true,
              }));
            }
          }}
        />
      ) : (
        <div className="flex h-full items-center justify-center px-4 text-center text-sm text-zinc-500">
          {failed
            ? "이미지를 불러오지 못했습니다."
            : "metadata 이미지 확인 중"}
        </div>
      )}
    </div>
  );
}

export default function Home() {
  const mounted = useSyncExternalStore(
    subscribeMounted,
    getClientSnapshot,
    getServerSnapshot,
  );
  const { address, isConnected } = useAccount();
  const chainId = useChainId();
  const { connect, connectors, isPending: isConnecting } = useConnect();
  const { disconnect } = useDisconnect();
  const { switchChain, isPending: isSwitching } = useSwitchChain();

  const [mintUri, setMintUri] = useState("");
  const [mintRarity, setMintRarity] = useState(rarityOptions[0]);
  const [pinataFile, setPinataFile] = useState<File | null>(null);
  const [pinataName, setPinataName] = useState("");
  const [pinataDescription, setPinataDescription] = useState("");
  const [pinataExternalUrl, setPinataExternalUrl] = useState("");
  const [pinataUploading, setPinataUploading] = useState(false);
  const [pinataError, setPinataError] = useState("");
  const [pinnedMetadata, setPinnedMetadata] = useState<PinnedMetadata | null>(null);
  const [listingPrices, setListingPrices] = useState<Record<string, string>>({});
  const [updatePrices, setUpdatePrices] = useState<Record<string, string>>({});
  const [approvalAmounts, setApprovalAmounts] = useState<Record<string, string>>({});

  const displayConnected = mounted && isConnected;
  const activeAddress = displayConnected ? address : undefined;
  const isCorrectNetwork = chainId === sepolia.id;

  const {
    writeContract,
    data: txHash,
    error: writeError,
    isPending: isWritePending,
  } = useWriteContract();

  const {
    isLoading: isTxLoading,
    isSuccess: isTxSuccess,
    error: receiptError,
  } = useWaitForTransactionReceipt({
    hash: txHash,
    query: { enabled: Boolean(txHash) },
  });

  const {
    data: balance,
    refetch: refetchBalance,
  } = useReadContract({
    address: tokenAddress,
    abi: tokenABI,
    functionName: "balanceOf",
    args: [activeAddress as Address],
    query: { enabled: contractsConfigured && Boolean(activeAddress) },
  });

  const {
    data: claimed,
    refetch: refetchClaimed,
  } = useReadContract({
    address: tokenAddress,
    abi: tokenABI,
    functionName: "claimed",
    args: [activeAddress as Address],
    query: { enabled: contractsConfigured && Boolean(activeAddress) },
  });

  const {
    data: allowance,
    refetch: refetchAllowance,
  } = useReadContract({
    address: tokenAddress,
    abi: tokenABI,
    functionName: "allowance",
    args: [activeAddress as Address, marketplaceAddress],
    query: { enabled: contractsConfigured && Boolean(activeAddress) },
  });

  const {
    data: totalSupply,
    refetch: refetchTotalSupply,
  } = useReadContract({
    address: nftAddress,
    abi: nftABI,
    functionName: "totalSupply",
    query: { enabled: contractsConfigured },
  });

  const tokenCount = Number(totalSupply ?? 0n);

  const tokenByIndexContracts = useMemo(
    () =>
      Array.from({ length: tokenCount }, (_, index) => ({
        address: nftAddress,
        abi: nftABI,
        functionName: "tokenByIndex",
        args: [BigInt(index)],
      })),
    [tokenCount],
  );

  const {
    data: tokenIdResults,
    refetch: refetchTokenIds,
  } = useReadContracts({
    contracts: tokenByIndexContracts,
    query: { enabled: contractsConfigured && tokenCount > 0 },
  });

  const tokenIds = useMemo(
    () =>
      (tokenIdResults ?? [])
        .filter((result) => result.status === "success")
        .map((result) => result.result as bigint),
    [tokenIdResults],
  );

  const nftDetailContracts = useMemo(
    () =>
      tokenIds.flatMap((tokenId) => [
        {
          address: nftAddress,
          abi: nftABI,
          functionName: "ownerOf",
          args: [tokenId],
        },
        {
          address: nftAddress,
          abi: nftABI,
          functionName: "tokenURI",
          args: [tokenId],
        },
        {
          address: nftAddress,
          abi: nftABI,
          functionName: "getTokenRarity",
          args: [tokenId],
        },
        {
          address: marketplaceAddress,
          abi: marketplaceABI,
          functionName: "getListing",
          args: [tokenId],
        },
      ]),
    [tokenIds],
  );

  const {
    data: nftDetailResults,
    refetch: refetchNftDetails,
  } = useReadContracts({
    contracts: nftDetailContracts,
    query: { enabled: contractsConfigured && tokenIds.length > 0 },
  });

  const nfts = useMemo<NFTItem[]>(() => {
    if (!nftDetailResults) return [];

    return tokenIds.map((tokenId, index) => {
      const base = index * 4;
      const ownerResult = nftDetailResults[base];
      const uriResult = nftDetailResults[base + 1];
      const rarityResult = nftDetailResults[base + 2];
      const listingResult = nftDetailResults[base + 3];

      const listingTuple =
        listingResult?.status === "success"
          ? (listingResult.result as unknown as readonly [
              bigint,
              Address,
              boolean,
            ])
          : undefined;

      return {
        tokenId,
        owner:
          ownerResult?.status === "success"
            ? (ownerResult.result as unknown as Address)
            : null,
        tokenURI:
          uriResult?.status === "success" ? String(uriResult.result) : "",
        rarity:
          rarityResult?.status === "success"
            ? String(rarityResult.result)
            : "Unknown",
        listing: {
          price: listingTuple?.[0] ?? 0n,
          seller: listingTuple?.[1] ?? "0x0000000000000000000000000000000000000000",
          isListed: listingTuple?.[2] ?? false,
        },
      };
    });
  }, [nftDetailResults, tokenIds]);

  const refreshAll = useCallback(() => {
    void refetchBalance();
    void refetchClaimed();
    void refetchAllowance();
    void refetchTotalSupply();
    void refetchTokenIds();
    void refetchNftDetails();
  }, [
    refetchAllowance,
    refetchBalance,
    refetchClaimed,
    refetchNftDetails,
    refetchTokenIds,
    refetchTotalSupply,
  ]);

  useEffect(() => {
    if (isTxSuccess) {
      refreshAll();
    }
  }, [isTxSuccess, refreshAll]);

  useWatchContractEvent({
    address: marketplaceAddress,
    abi: marketplaceABI,
    eventName: "NFTListed",
    onLogs: refreshAll,
    enabled: contractsConfigured,
  });

  useWatchContractEvent({
    address: marketplaceAddress,
    abi: marketplaceABI,
    eventName: "NFTBought",
    onLogs: refreshAll,
    enabled: contractsConfigured,
  });

  useWatchContractEvent({
    address: marketplaceAddress,
    abi: marketplaceABI,
    eventName: "ListingPriceUpdated",
    onLogs: refreshAll,
    enabled: contractsConfigured,
  });

  useWatchContractEvent({
    address: tokenAddress,
    abi: tokenABI,
    eventName: "Transfer",
    onLogs: refreshAll,
    enabled: contractsConfigured,
  });

  useWatchContractEvent({
    address: nftAddress,
    abi: nftABI,
    eventName: "Transfer",
    onLogs: refreshAll,
    enabled: contractsConfigured,
  });

  const busy = isWritePending || isTxLoading || pinataUploading;

  const connectWallet = () => {
    const connector = connectors[0];
    if (connector) {
      connect({ connector });
    }
  };

  const requireReady = contractsConfigured && displayConnected && isCorrectNetwork;

  const claimTokens = () => {
    writeContract({
      address: tokenAddress,
      abi: tokenABI,
      functionName: "claimTokens",
    });
  };

  const mintNFT = () => {
    if (!activeAddress || !mintUri.trim()) return;

    writeContract({
      address: nftAddress,
      abi: nftABI,
      functionName: "mintNFT",
      args: [activeAddress, mintUri.trim(), mintRarity],
    });
  };

  const uploadToPinata = async () => {
    setPinataError("");
    setPinnedMetadata(null);

    if (!pinataFile) {
      setPinataError("업로드할 이미지 파일을 선택하세요.");
      return;
    }

    setPinataUploading(true);

    try {
      const formData = new FormData();
      formData.append("file", pinataFile);
      formData.append("name", pinataName);
      formData.append("description", pinataDescription);
      formData.append("externalUrl", pinataExternalUrl);
      formData.append("rarity", mintRarity);

      const response = await fetch("/api/pinata", {
        method: "POST",
        body: formData,
      });
      const payload = await response.json();

      if (!response.ok) {
        throw new Error(payload.error || "Pinata 업로드에 실패했습니다.");
      }

      setPinnedMetadata(payload as PinnedMetadata);
      setMintUri((payload as PinnedMetadata).metadataUri);
    } catch (error) {
      setPinataError(error instanceof Error ? error.message : String(error));
    } finally {
      setPinataUploading(false);
    }
  };

  const approveNFT = (tokenId: bigint) => {
    writeContract({
      address: nftAddress,
      abi: nftABI,
      functionName: "approve",
      args: [marketplaceAddress, tokenId],
    });
  };

  const listNFT = (tokenId: bigint) => {
    const price = listingPrices[tokenId.toString()];
    if (!price) return;

    writeContract({
      address: marketplaceAddress,
      abi: marketplaceABI,
      functionName: "listNFT",
      args: [tokenId, toTokenAmount(price)],
    });
  };

  const approveToken = (tokenId: bigint, price: bigint) => {
    const manualAmount = approvalAmounts[tokenId.toString()];
    const amount = manualAmount ? toTokenAmount(manualAmount) : price;

    writeContract({
      address: tokenAddress,
      abi: tokenABI,
      functionName: "approve",
      args: [marketplaceAddress, amount],
    });
  };

  const buyNFT = (tokenId: bigint) => {
    writeContract({
      address: marketplaceAddress,
      abi: marketplaceABI,
      functionName: "buyNFT",
      args: [tokenId],
    });
  };

  const updateListingPrice = (tokenId: bigint) => {
    const price = updatePrices[tokenId.toString()];
    if (!price) return;

    writeContract({
      address: marketplaceAddress,
      abi: marketplaceABI,
      functionName: "updateListingPrice",
      args: [tokenId, toTokenAmount(price)],
    });
  };

  const cancelListing = (tokenId: bigint) => {
    writeContract({
      address: marketplaceAddress,
      abi: marketplaceABI,
      functionName: "cancelListing",
      args: [tokenId],
    });
  };

  return (
    <main className="min-h-screen bg-[#f7f6f2] text-zinc-950">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8">
        <header className="flex flex-col gap-4 border-b border-zinc-300 pb-5 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase text-emerald-700">
              Blockchain Final Project
            </p>
            <h1 className="mt-1 text-3xl font-semibold tracking-normal">
              NFT Marketplace
            </h1>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-zinc-600">
              ERC-20 결제 토큰, ERC-721 NFT, Marketplace 컨트랙트를 함께
              사용하는 실습 앱입니다. 추가 기능은 테스트 토큰 수령, NFT
              등급 저장, 판매 가격 변경입니다.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {displayConnected ? (
              <>
                <span className="rounded-md border border-zinc-300 bg-white px-3 py-2 font-mono text-sm">
                  {shortAddress(activeAddress)}
                </span>
                <ActionButton variant="secondary" onClick={() => disconnect()}>
                  <XCircle size={16} />
                  연결 해제
                </ActionButton>
              </>
            ) : (
              <ActionButton onClick={connectWallet} disabled={isConnecting}>
                <Wallet size={16} />
                지갑 연결
              </ActionButton>
            )}
          </div>
        </header>

        {!contractsConfigured && (
          <section className="rounded-md border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
            <p className="font-semibold">컨트랙트 주소 설정이 필요합니다.</p>
            <p className="mt-1">
              `.env.local`에 `NEXT_PUBLIC_TOKEN_ADDRESS`,
              `NEXT_PUBLIC_NFT_ADDRESS`, `NEXT_PUBLIC_MARKETPLACE_ADDRESS`를
              입력한 뒤 개발 서버를 다시 실행하세요.
            </p>
          </section>
        )}

        {displayConnected && !isCorrectNetwork && (
          <section className="rounded-md border border-red-300 bg-red-50 p-4 text-sm text-red-950">
            <p className="font-semibold">Sepolia 네트워크로 전환해야 합니다.</p>
            <div className="mt-3">
              <ActionButton
                variant="danger"
                disabled={isSwitching}
                onClick={() => switchChain({ chainId: sepolia.id })}
              >
                <Plug size={16} />
                Sepolia로 전환
              </ActionButton>
            </div>
          </section>
        )}

        <section className="grid gap-4 md:grid-cols-3">
          <div className="rounded-md border border-zinc-300 bg-white p-4">
            <p className="text-xs font-semibold uppercase text-zinc-500">
              토큰 잔액
            </p>
            <p className="mt-2 text-2xl font-semibold">{formatToken(balance)} MKT</p>
          </div>
          <div className="rounded-md border border-zinc-300 bg-white p-4">
            <p className="text-xs font-semibold uppercase text-zinc-500">
              Marketplace 승인량
            </p>
            <p className="mt-2 text-2xl font-semibold">
              {formatToken(allowance)} MKT
            </p>
          </div>
          <div className="rounded-md border border-zinc-300 bg-white p-4">
            <p className="text-xs font-semibold uppercase text-zinc-500">
              전체 NFT
            </p>
            <p className="mt-2 text-2xl font-semibold">{tokenCount} 개</p>
          </div>
        </section>

        <section className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
          <div className="rounded-md border border-zinc-300 bg-white p-5">
            <SectionTitle
              icon={<Coins size={16} />}
              title="ERC-20 추가 기능"
              description="테스트 토큰을 1회 수령하는 faucet 기능입니다."
            />
            <ActionButton
              onClick={claimTokens}
              disabled={!requireReady || busy || Boolean(claimed)}
            >
              <BadgeDollarSign size={16} />
              {claimed ? "이미 수령함" : "테스트 토큰 받기"}
            </ActionButton>
          </div>

          <div className="rounded-md border border-zinc-300 bg-white p-5">
            <SectionTitle
              icon={<Gem size={16} />}
              title="ERC-721 추가 기능"
              description="사진을 Pinata IPFS에 올리고 metadata URI와 등급 정보를 저장합니다."
            />
            <div className="grid gap-3 md:grid-cols-2">
              <input
                value={pinataName}
                onChange={(event) => setPinataName(event.target.value)}
                placeholder="NFT 이름"
                className="h-10 rounded-md border border-zinc-300 px-3 text-sm outline-none focus:border-emerald-600"
              />
              <input
                type="file"
                accept="image/*"
                onChange={(event) => setPinataFile(event.target.files?.[0] ?? null)}
                className="h-10 rounded-md border border-zinc-300 px-3 py-1.5 text-sm outline-none file:mr-3 file:rounded file:border-0 file:bg-zinc-950 file:px-3 file:py-1 file:text-white focus:border-emerald-600"
              />
              <input
                value={pinataDescription}
                onChange={(event) => setPinataDescription(event.target.value)}
                placeholder="NFT 설명"
                className="h-10 rounded-md border border-zinc-300 px-3 text-sm outline-none focus:border-emerald-600"
              />
              <input
                value={pinataExternalUrl}
                onChange={(event) => setPinataExternalUrl(event.target.value)}
                placeholder="외부 링크 선택사항"
                className="h-10 rounded-md border border-zinc-300 px-3 text-sm outline-none focus:border-emerald-600"
              />
            </div>
            <div className="mt-3 grid gap-3 md:grid-cols-[1fr_160px_auto_auto]">
              <input
                value={mintUri}
                onChange={(event) => setMintUri(event.target.value)}
                placeholder="Pinata 업로드 후 metadata URI 자동 입력"
                className="h-10 rounded-md border border-zinc-300 px-3 text-sm outline-none focus:border-emerald-600"
              />
              <select
                value={mintRarity}
                onChange={(event) => setMintRarity(event.target.value)}
                className="h-10 rounded-md border border-zinc-300 px-3 text-sm outline-none focus:border-emerald-600"
              >
                {rarityOptions.map((rarity) => (
                  <option key={rarity}>{rarity}</option>
                ))}
              </select>
              <ActionButton
                variant="secondary"
                onClick={uploadToPinata}
                disabled={busy || !pinataFile}
              >
                <RefreshCw size={16} />
                {pinataUploading ? "업로드 중" : "Pinata 업로드"}
              </ActionButton>
              <ActionButton
                onClick={mintNFT}
                disabled={!requireReady || busy || !mintUri.trim()}
              >
                <Gem size={16} />
                NFT 민팅
              </ActionButton>
            </div>
            {pinnedMetadata && (
              <p className="mt-3 break-all rounded-md border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
                Metadata URI: {pinnedMetadata.metadataUri}
              </p>
            )}
            {pinataError && (
              <p className="mt-3 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800">
                {pinataError}
              </p>
            )}
          </div>
        </section>

        <section className="rounded-md border border-zinc-300 bg-white p-5">
          <SectionTitle
            icon={<Tag size={16} />}
            title="NFT 목록 및 Marketplace"
            description="내 NFT 판매 등록, 구매, 판매자 가격 변경을 처리합니다."
          />

          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-zinc-600">
              판매 중인 NFT는 가격과 판매자 주소가 표시됩니다.
            </p>
            <ActionButton variant="secondary" onClick={refreshAll}>
              <RefreshCw size={16} />
              새로고침
            </ActionButton>
          </div>

          {nfts.length === 0 ? (
            <div className="rounded-md border border-dashed border-zinc-300 p-8 text-center text-sm text-zinc-500">
              아직 조회된 NFT가 없습니다. NFT를 민팅하거나 컨트랙트 주소를
              확인하세요.
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {nfts.map((nft) => {
                const key = nft.tokenId.toString();
                const isOwner =
                  activeAddress &&
                  nft.owner?.toLowerCase() === activeAddress.toLowerCase();
                const isSeller =
                  activeAddress &&
                  nft.listing.seller.toLowerCase() ===
                    activeAddress.toLowerCase();
                const needsTokenApproval =
                  nft.listing.isListed && (allowance ?? 0n) < nft.listing.price;

                return (
                  <article
                    key={key}
                    className="flex min-h-[360px] flex-col rounded-md border border-zinc-300 bg-[#fbfaf7] p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-mono text-sm text-zinc-500">
                          Token #{key}
                        </p>
                        <h2 className="mt-1 text-xl font-semibold">
                          {nft.rarity} NFT
                        </h2>
                      </div>
                      <span className="rounded-md bg-emerald-100 px-2 py-1 text-xs font-semibold text-emerald-800">
                        {nft.rarity}
                      </span>
                    </div>

                    <NftImage tokenURI={nft.tokenURI} tokenId={nft.tokenId} />

                    <dl className="mt-4 grid gap-2 text-sm">
                      <div>
                        <dt className="text-zinc-500">Owner</dt>
                        <dd className="font-mono">{shortAddress(nft.owner ?? "")}</dd>
                      </div>
                      <div>
                        <dt className="text-zinc-500">Metadata URI</dt>
                        <dd className="break-all font-mono text-xs">
                          {nft.tokenURI || "-"}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-zinc-500">Listing</dt>
                        <dd>
                          {nft.listing.isListed
                            ? `${formatToken(nft.listing.price)} MKT`
                            : "판매 등록 전"}
                        </dd>
                      </div>
                    </dl>

                    <div className="mt-auto flex flex-col gap-3 pt-4">
                      {isOwner && !nft.listing.isListed && (
                        <div className="grid gap-2">
                          <input
                            value={listingPrices[key] ?? ""}
                            onChange={(event) =>
                              setListingPrices((prev) => ({
                                ...prev,
                                [key]: event.target.value,
                              }))
                            }
                            placeholder="판매 가격 (MKT)"
                            className="h-10 rounded-md border border-zinc-300 px-3 text-sm outline-none focus:border-emerald-600"
                          />
                          <div className="grid grid-cols-2 gap-2">
                            <ActionButton
                              variant="secondary"
                              onClick={() => approveNFT(nft.tokenId)}
                              disabled={!requireReady || busy}
                            >
                              <ShieldCheck size={16} />
                              NFT 승인
                            </ActionButton>
                            <ActionButton
                              onClick={() => listNFT(nft.tokenId)}
                              disabled={
                                !requireReady || busy || !listingPrices[key]
                              }
                            >
                              <Tag size={16} />
                              판매 등록
                            </ActionButton>
                          </div>
                        </div>
                      )}

                      {nft.listing.isListed && !isSeller && (
                        <div className="grid gap-2">
                          {needsTokenApproval ? (
                            <>
                              <input
                                value={approvalAmounts[key] ?? ""}
                                onChange={(event) =>
                                  setApprovalAmounts((prev) => ({
                                    ...prev,
                                    [key]: event.target.value,
                                  }))
                                }
                                placeholder={`${formatToken(nft.listing.price)} MKT 승인`}
                                className="h-10 rounded-md border border-zinc-300 px-3 text-sm outline-none focus:border-emerald-600"
                              />
                              <ActionButton
                                onClick={() =>
                                  approveToken(nft.tokenId, nft.listing.price)
                                }
                                disabled={!requireReady || busy}
                              >
                                <ShieldCheck size={16} />
                                ERC-20 승인
                              </ActionButton>
                            </>
                          ) : (
                            <ActionButton
                              onClick={() => buyNFT(nft.tokenId)}
                              disabled={!requireReady || busy}
                            >
                              <ShoppingCart size={16} />
                              구매하기
                            </ActionButton>
                          )}
                        </div>
                      )}

                      {nft.listing.isListed && isSeller && (
                        <div className="grid gap-2">
                          <input
                            value={updatePrices[key] ?? ""}
                            onChange={(event) =>
                              setUpdatePrices((prev) => ({
                                ...prev,
                                [key]: event.target.value,
                              }))
                            }
                            placeholder="새 가격 (MKT)"
                            className="h-10 rounded-md border border-zinc-300 px-3 text-sm outline-none focus:border-emerald-600"
                          />
                          <div className="grid grid-cols-2 gap-2">
                            <ActionButton
                              onClick={() => updateListingPrice(nft.tokenId)}
                              disabled={!requireReady || busy || !updatePrices[key]}
                            >
                              <Pencil size={16} />
                              가격 변경
                            </ActionButton>
                            <ActionButton
                              variant="danger"
                              onClick={() => cancelListing(nft.tokenId)}
                              disabled={!requireReady || busy}
                            >
                              <XCircle size={16} />
                              판매 취소
                            </ActionButton>
                          </div>
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <section className="rounded-md border border-zinc-300 bg-white p-4 text-sm">
          <div className="flex items-start gap-3">
            {busy ? (
              <Loader2 className="mt-0.5 animate-spin text-emerald-700" size={18} />
            ) : isTxSuccess ? (
              <CheckCircle2 className="mt-0.5 text-emerald-700" size={18} />
            ) : (
              <RefreshCw className="mt-0.5 text-zinc-500" size={18} />
            )}
            <div>
              <p className="font-semibold">트랜잭션 상태</p>
              <p className="mt-1 text-zinc-600">
                {busy
                  ? "지갑 서명 또는 블록 확정을 기다리는 중입니다."
                  : txHash
                    ? `최근 트랜잭션: ${shortAddress(txHash)}`
                    : "아직 실행된 트랜잭션이 없습니다."}
              </p>
              {(writeError || receiptError) && (
                <p className="mt-2 text-red-700">
                  {(writeError || receiptError)?.message}
                </p>
              )}
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
