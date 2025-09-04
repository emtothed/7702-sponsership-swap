// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@uniswap/v3-periphery/contracts/interfaces/ISwapRouter.sol";
import "@uniswap/v3-periphery/contracts/interfaces/IQuoter.sol";
import "@uniswap/v3-core/contracts/interfaces/IUniswapV3Pool.sol";

interface IERC20 {
    function transfer(address to, uint256 amount) external returns (bool);
    function transferFrom(address from, address to, uint256 amount) external returns (bool);
    function approve(address spender, uint256 amount) external returns (bool);
}

contract SwapDelegation {
    ISwapRouter public immutable swapRouter;
    uint24 public constant poolFee = 3000; // 0.3% pool fee
    uint256 public constant SPONSOR_FEE_BPS = 10; // 0.1% fee for sponsor

    constructor(address _swapRouter) {
        swapRouter = ISwapRouter(_swapRouter);
    }

    receive() external payable {
        // Allow contract to receive ETH if needed
        // This is optional and can be removed if not required
    }

    function swapWithSponsor(address tokenIn, address tokenOut, uint256 amountIn, address sponsor) external {
        // ---------------------- V1
        // Transfer tokens from sender to this contract
        // require(IERC20(tokenIn).transferFrom(msg.sender, address(this), amountIn), "Transfer failed");
        // Approve router to spend token
        // require(IERC20(tokenIn).approve(address(swapRouter), amountIn), "Approve failed");

        // ---------------------- V2
        // approve the swap router to spend the input token
        require(IERC20(tokenIn).approve(address(swapRouter), amountIn * 2), "Approve failed");

        // Prepare the swap params
        ISwapRouter.ExactInputSingleParams memory params = ISwapRouter.ExactInputSingleParams({
            tokenIn: tokenIn,
            tokenOut: tokenOut,
            fee: poolFee,
            recipient: address(this), // First receive tokens here to take sponsor fee
            deadline: block.timestamp + 30 minutes, // Use the provided deadline
            amountIn: amountIn,
            amountOutMinimum: 0,
            sqrtPriceLimitX96: 0
        });

        // Execute swap
        uint256 amountOut = swapRouter.exactInputSingle(params);

        // Calculate sponsor fee (0.1% of output amount)
        uint256 sponsorFee = (amountOut * SPONSOR_FEE_BPS) / 1000;

        // Transfer tokens to recipient minus sponsor fee
        require(IERC20(tokenOut).transfer(msg.sender, amountOut - sponsorFee), "Transfer to recipient failed");

        // Transfer sponsor fee
        if (sponsorFee > 0) {
            require(IERC20(tokenOut).transfer(sponsor, sponsorFee), "Transfer fee failed");
        }
    }
}
