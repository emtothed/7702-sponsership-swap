// install: npm i viem
import { privateKeyToAccount } from "viem/accounts";
import { createWalletClient, http } from "viem";
import { encodeFunctionData } from "viem";
import type { Abi } from "viem";
import { mainnet } from "viem/chains";

// ---------------- CONFIG ----------------
const RPC = "http://127.0.0.1:8545";

// Test private keys (replace with real ones)
const ALICE_PK =
    "0xbcd230e21579bc63c8d70596f31449c9810f59a61866ea9c2010250309d34dab"; // Alice - has no ETH
const SPONSOR_PK =
    "0x490b05265d8117eca55ec0e75b5773f5c98b32ed958ff487c212db63416bb711"; // Sponsor - pays gas

// Contract and token addresses (Sepolia testnet)
const SWAP_DELEGATION_ADDRESS = "0x32cd5ecdA7f2B8633C00A0434DE28Db111E60636"; // SwapDelegation contract address
const USDC_ADDRESS = "0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48"; // mainnet USDC
const USDT_ADDRESS = "0xdac17f958d2ee523a2206206994597c13d831ec7"; // mainnet USDT
const AMOUNT_IN = 3n * 10n ** 6n; // 3 USDC (6 decimals)
const MIN_AMOUNT_OUT = 1n * 10n ** 6n; // Minimum 2 USDT expected out (with slippage)
const DEADLINE = BigInt(Math.floor(Date.now() / 1000) + 3600); // 1 hour from now
// -----------------------------------------

// SwapDelegation contract ABI
const swapDelegationAbi: Abi = [
    {
        inputs: [
            { internalType: "address", name: "tokenIn", type: "address" },
            { internalType: "address", name: "tokenOut", type: "address" },
            { internalType: "uint256", name: "amountIn", type: "uint256" },
            {
                internalType: "uint256",
                name: "amountOutMinimum",
                type: "uint256",
            },
            { internalType: "address", name: "sponsor", type: "address" },
            { internalType: "uint256", name: "deadline", type: "uint256" },
        ],
        name: "swapWithSponsor",
        outputs: [],
        stateMutability: "nonpayable",
        type: "function",
    },
];

async function main() {
    // Setup accounts
    const alice = privateKeyToAccount(ALICE_PK);
    const sponsor = privateKeyToAccount(SPONSOR_PK);

    // Create wallet client for the sponsor (gas payer) on Sepolia
    const walletClient = createWalletClient({
        account: sponsor,
        chain: mainnet,
        transport: http(RPC),
    });

    // 1) Alice signs the authorization
    const authorization = await walletClient.signAuthorization({
        account: alice,
        contractAddress: SWAP_DELEGATION_ADDRESS,
        executor: sponsor,
    });

    // 2) Encode the swapWithSponsor function call
    const data = encodeFunctionData({
        abi: swapDelegationAbi,
        functionName: "swapWithSponsor",
        args: [
            USDC_ADDRESS, // tokenIn
            USDT_ADDRESS, // tokenOut
            AMOUNT_IN, // amountIn
            MIN_AMOUNT_OUT, // amountOutMinimum
            sponsor.address, // sponsor
            DEADLINE, // deadline
        ],
    });

    // 3) Sponsor sends the transaction with Alice's authorization
    const txHash = await walletClient.sendTransaction({
        authorizationList: [authorization],
        to: alice.address,
        data,
    });

    console.log("Transaction hash:", txHash);
}

main().catch(console.error);
