// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "forge-std/Script.sol";
import "../src/SwapDelegation.sol";

contract DeploySwapDelegation is Script {
    function getRouterAddress(uint256 chainId) internal pure returns (address) {
        if (chainId == 1) return 0x68b3465833fb72A70ecDF485E0e4C7bD8665Fc45; // Mainnet
        if (chainId == 11155111) return 0x3bFA4769FB09eefC5a80d6E87c3B9C650f7Ae48E; // Sepolia
        revert("Unsupported chain");
    }

    function run() external {
        uint256 chainId = block.chainid;
        console.log("Deploying SwapDelegation on chain ID:", chainId);
        uint256 deployerPrivateKey = chainId == 1 ? vm.envUint("MAINNET_KEY") : vm.envUint("TESTNET_KEY");

        vm.startBroadcast(deployerPrivateKey);
        SwapDelegation swapDelegation = new SwapDelegation(getRouterAddress(chainId));
        console.log("SwapDelegation deployed at:", address(swapDelegation));

        vm.stopBroadcast();
    }
}
