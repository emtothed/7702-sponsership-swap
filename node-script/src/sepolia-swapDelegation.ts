// install: npm i viem
import * as dotenv from "dotenv";
dotenv.config();
import { privateKeyToAccount } from "viem/accounts";
import { createWalletClient, http } from "viem";
import { encodeFunctionData } from "viem";
import { sepolia } from "viem/chains";
import { abi as swapDelegationAbi } from "/home/legion_ubuntu/MyCodes/simorgh/test-eip7702-sponsership/swap-delegation/contract/out/SwapDelegation.sol/SwapDelegation.json";
import { transactions as latestDeplyment } from "../../contract/broadcast/DeploySwapDelegation.s.sol/11155111/run-latest.json";
// ---------------- CONFIG ----------------
const RPC = "https://ethereum-sepolia-rpc.publicnode.com";

// Test private keys (replace with real ones)
const ALICE_PK = process.env.ALICE_PK as `0x${string}`; // Alice - has no ETH
const SPONSOR_PK = process.env.SPONSOR_PK as `0x${string}`; // Sponsor - pays gas

// Contract and token addresses (Sepolia testnet)
const SWAP_DELEGATION_ADDRESS = latestDeplyment[0]
    .contractAddress as `0x${string}`; // SwapDelegation contract address

console.log("SwapDelegation contract address:", SWAP_DELEGATION_ADDRESS);

const USDC_ADDRESS = "0x1c7d4b196cb0c7b01d743fbc6116a902379c7238"; // Sepolia USDC
const USDT_ADDRESS = "0x7169D38820dfd117C3FA1f22a697dBA58d90BA06"; // Sepolia USDT

const AMOUNT_IN = 500n; // 0.00005 USDC (6 decimals)
const MIN_AMOUNT_OUT = 0n; // Minimum 2 USDT expected out (with slippage)
const DEADLINE = Math.floor(Date.now() / 1000 + 60 * 10); // 10 m from now
// -----------------------------------------

async function main() {
    // Setup accounts
    const alice = privateKeyToAccount(ALICE_PK);
    const sponsor = privateKeyToAccount(SPONSOR_PK);

    // Create wallet client for the sponsor (gas payer) on Sepolia
    const walletClient = createWalletClient({
        account: sponsor,
        chain: sepolia,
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
            sponsor.address, // sponsor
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
