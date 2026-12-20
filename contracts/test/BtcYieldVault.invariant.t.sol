// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";

import {BtcYieldVault} from "../src/BtcYieldVault.sol";
import {ISwapper} from "../src/interfaces/ISwapper.sol";
import {MockERC20} from "./mocks/MockERC20.sol";
import {MockStrategy} from "./mocks/MockStrategy.sol";
import {MockSwapper} from "./mocks/MockSwapper.sol";

/// @notice Drives the vault with random sequences of user and keeper actions and keeps the
/// ghost numbers the invariants compare against.
contract VaultHandler is Test {
    uint256 constant USDC = 1e6;

    BtcYieldVault public vault;
    MockERC20 public usdc;
    MockERC20 public cbbtc;
    MockStrategy public strategy;
    MockSwapper public swapper;
    address public keeper;

    address[3] public actors;
    /// Principal each actor should be able to withdraw 1:1 while no loss happened.
    mapping(address => uint256) public principal;
    /// Once the strategy lost money, principal is no longer 1:1 (pro-rata instead).
    bool public hadLoss;
    uint256 public calls;

    constructor(
        BtcYieldVault vault_,
        MockERC20 usdc_,
        MockERC20 cbbtc_,
        MockStrategy strategy_,
        MockSwapper swapper_,
        address keeper_
    ) {
        vault = vault_;
        usdc = usdc_;
        cbbtc = cbbtc_;
        strategy = strategy_;
        swapper = swapper_;
        keeper = keeper_;
        actors = [makeAddr("inv-alice"), makeAddr("inv-bob"), makeAddr("inv-carol")];
    }

    function actorCount() external pure returns (uint256) {
        return 3;
    }

    function _actor(uint256 seed) internal view returns (address) {
        return actors[seed % 3];
    }

    function deposit(uint256 seed, uint256 amount) external {
        address user = _actor(seed);
        amount = bound(amount, 1, 1_000_000 * USDC);
        uint256 max = vault.maxDeposit(user);
        if (max == 0) return;
        if (amount > max) amount = max;
        usdc.mint(user, amount);
        vm.startPrank(user);
        usdc.approve(address(vault), amount);
        vault.deposit(amount, user);
        vm.stopPrank();
        principal[user] += amount;
        calls++;
    }

    function withdraw(uint256 seed, uint256 part) external {
        address user = _actor(seed);
        uint256 shares = vault.balanceOf(user);
        if (shares == 0) return;
        shares = bound(part, 1, shares);
        vm.prank(user);
        uint256 out = vault.withdraw(shares, user, user);
        if (!hadLoss) assertEq(out, shares, "principal 1:1 without loss");
        principal[user] -= shares;
        calls++;
    }

    function transfer(uint256 fromSeed, uint256 toSeed, uint256 part) external {
        address from = _actor(fromSeed);
        address to = _actor(toSeed);
        uint256 shares = vault.balanceOf(from);
        if (shares == 0 || from == to) return;
        shares = bound(part, 1, shares);
        vm.prank(from);
        vault.transfer(to, shares);
        principal[from] -= shares;
        principal[to] += shares;
        calls++;
    }

    function claim(uint256 seed) external {
        address user = _actor(seed);
        vm.prank(user);
        vault.claim(user);
        calls++;
    }

    function profit(uint256 amount) external {
        usdc.mint(address(strategy), bound(amount, 1, 100_000 * USDC));
        calls++;
    }

    function loss(uint256 amount) external {
        uint256 held = usdc.balanceOf(address(strategy));
        // Losses are rare, so most runs also exercise the no-loss rules.
        if (held == 0 || amount % 16 != 0) return;
        usdc.burn(address(strategy), bound(amount, 1, held / 10 + 1));
        hadLoss = true;
        calls++;
    }

    function harvest(uint256 rate) external {
        // BTC price moves between harvests: 300 to 3000 sats per USDC.
        swapper.setRate(bound(rate, 300, 3_000), USDC);
        vm.prank(keeper);
        try vault.harvest(0) {} catch {}
        calls++;
    }
}

/// @notice Rules that must hold after any sequence of actions:
/// 1. Without a loss the vault always holds at least what belongs to depositors.
/// 2. Every claimable reward is backed by cbBTC in the vault.
/// 3. Shares stay 1:1 with each depositor's principal (no one gets someone else's principal).
/// 4. Everyone can exit, even if the swapper (oracle) is down, and gets their principal back.
contract BtcYieldVaultInvariantTest is Test {
    uint256 constant USDC = 1e6;

    BtcYieldVault vault;
    MockERC20 usdc;
    MockERC20 cbbtc;
    MockStrategy strategy;
    MockSwapper swapper;
    VaultHandler handler;

    address admin = makeAddr("admin");
    address keeper = makeAddr("keeper");

    function setUp() public {
        usdc = new MockERC20("USD Coin", "USDC", 6);
        cbbtc = new MockERC20("Coinbase Wrapped BTC", "cbBTC", 8);
        swapper = new MockSwapper(1000, USDC);
        vault = new BtcYieldVault(
            BtcYieldVault.Config({
                asset: IERC20(address(usdc)),
                rewardToken: IERC20(address(cbbtc)),
                name: "Hamstr Dollar",
                symbol: "hamUSDC",
                admin: admin,
                guardian: makeAddr("guardian"),
                keeper: keeper,
                feeRecipient: makeAddr("treasury"),
                performanceFee: 1_000,
                weth: address(0)
            })
        );
        strategy = new MockStrategy(address(vault), address(usdc));
        vm.startPrank(admin);
        vault.setStrategy(strategy);
        vault.setSwapper(swapper);
        vault.setDepositCaps(type(uint128).max, type(uint128).max);
        vm.stopPrank();

        handler = new VaultHandler(vault, usdc, cbbtc, strategy, swapper, keeper);
        targetContract(address(handler));
    }

    function invariant_SolventWithoutLoss() public view {
        if (handler.hadLoss()) return;
        assertGe(vault.totalAssets(), vault.totalSupply() + vault.pendingYield(), "assets cover principal + booked yield");
    }

    function invariant_RewardsAreBacked() public view {
        uint256 owed;
        for (uint256 i; i < handler.actorCount(); i++) {
            (uint256 claimable,) = vault.positionOf(handler.actors(i));
            owed += claimable;
        }
        assertLe(owed, cbbtc.balanceOf(address(vault)), "claimable cbBTC is in the vault");
    }

    function invariant_SharesMatchPrincipal() public view {
        for (uint256 i; i < handler.actorCount(); i++) {
            address user = handler.actors(i);
            assertEq(vault.balanceOf(user), handler.principal(user), "shares = principal");
        }
    }

    /// Simulated on a snapshot: the swapper reverts (oracle down) and every depositor leaves.
    function invariant_EveryoneCanExitWithoutOracle() public {
        uint256 snap = vm.snapshotState();
        vm.mockCallRevert(address(swapper), abi.encodeWithSelector(ISwapper.swap.selector), "oracle down");
        uint256 assetsBefore = vault.totalAssets();
        uint256 paid;

        for (uint256 i; i < handler.actorCount(); i++) {
            address user = handler.actors(i);
            uint256 shares = vault.balanceOf(user);
            if (shares > 0) {
                vm.prank(user);
                uint256 out = vault.withdraw(shares, user, user);
                paid += out;
                if (!handler.hadLoss()) assertEq(out, shares, "full principal back");
                else assertLe(out, shares, "after a loss nobody gets more than their principal");
            }
            vm.prank(user);
            vault.claim(user); // rewards are paid in cbBTC already held, no swap needed
        }
        assertEq(vault.totalSupply(), 0, "everyone is out");
        assertLe(paid, assetsBefore, "never pays out more than the vault holds");

        vm.clearMockedCalls();
        vm.revertToStateAndDelete(snap);
    }

    function invariant_CallSummary() public view {
        // Keeps the run informative in -vv output; never fails.
        assertGe(handler.calls(), 0);
    }
}
