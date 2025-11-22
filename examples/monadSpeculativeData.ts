import dotenv from "dotenv";
import { MonoPulse } from "../src/index.js";
import type { FeedType } from "../src/utils/types.js";

/**
 * Comprehensive Example: Monad Speculative Execution Data
 *
 * This example demonstrates how to use MonoPulse to extract complete
 * block and log data from Monad's speculative execution feeds:
 * - monadNewHeads: Full block headers with all standard + Monad-specific fields
 * - monadLogs: Complete log entries with transaction context and commit state
 *
 * The new structure provides:
 * - Complete block header data (hash, parentHash, stateRoot, receiptsRoot, etc.)
 * - Gas usage information (gasLimit, gasUsed, baseFeePerGas)
 * - Block metadata (difficulty, nonce, mixHash, size)
 * - Monad-specific fields (blockId, commitState)
 * - Complete log data (logIndex, transactionIndex, removed status)
 * - Block hash references in logs
 *
 * Use cases:
 * - Build block explorers with complete block data
 * - Track gas usage patterns and optimize transactions
 * - Monitor state transitions and merkle roots
 * - Analyze log ordering and transaction flow
 * - Detect chain reorganizations (removed logs)
 */

async function main() {
  dotenv.config();
  dotenv.config({ path: ".env.local" });

  const rpcUrl = process.env.RPC_URL || process.env.WS_RPC_URL;
  if (!rpcUrl) throw new Error("RPC_URL is required (set it in .env or .env.local)");

  const feed: FeedType = process.env.FEED_MODE === "finalized" ? "finalized" : "speculative";
  console.log("\n" + "=".repeat(80));
  console.log("🔍 Monad Speculative Execution Data Monitor");
  console.log("=".repeat(80));
  console.log(`Feed Mode: ${feed}`);
  console.log(`RPC: ${rpcUrl.slice(0, 40)}...`);
  console.log("=".repeat(80) + "\n");

  const sdk = new MonoPulse({ provider: "ws", rpcUrl });

  // Track gas statistics
  const gasStats = {
    totalGasUsed: 0n,
    totalGasLimit: 0n,
    blockCount: 0,
    avgGasUtilization: 0,
  };

  console.log("📡 Subscribing to monadNewHeads for complete block data...\n");

  const stopBlockStats = await sdk.watchBlockStats(
    (stats) => {
      console.log("─".repeat(80));
      console.log(
        `📦 Block #${stats.blockNumber.toString()} ${stats.commitState ? `[${stats.commitState}]` : "[finalized]"}`,
      );
      console.log(`   Block ID: ${stats.blockId ?? "N/A"}`);
      console.log(`   Hash: ${stats.hash ?? "N/A"}`);
      console.log(`   Parent Hash: ${stats.parentHash ?? "N/A"}`);
      console.log(`   Miner: ${stats.miner ?? "N/A"}`);

      // Gas information
      if (stats.gasUsed && stats.gasLimit) {
        const gasUsed = BigInt(stats.gasUsed);
        const gasLimit = BigInt(stats.gasLimit);
        const utilization = Number((gasUsed * 100n) / gasLimit);

        console.log(
          `   ⛽ Gas Used: ${gasUsed.toString()} / ${gasLimit.toString()} (${utilization.toFixed(2)}%)`,
        );

        // Update gas stats
        gasStats.totalGasUsed += gasUsed;
        gasStats.totalGasLimit += gasLimit;
        gasStats.blockCount += 1;
        gasStats.avgGasUtilization = Number(
          (gasStats.totalGasUsed * 100n) / gasStats.totalGasLimit,
        );
      }

      if (stats.baseFeePerGas) {
        const baseFee = BigInt(stats.baseFeePerGas);
        const baseFeeGwei = Number(baseFee) / 1e9;
        console.log(`   💰 Base Fee: ${baseFeeGwei.toFixed(4)} Gwei`);
      }

      // State roots
      console.log(`   📝 State Root: ${stats.stateRoot?.slice(0, 20)}...`);
      console.log(`   📋 Transactions Root: ${stats.transactionsRoot?.slice(0, 20)}...`);
      console.log(`   📄 Receipts Root: ${stats.receiptsRoot?.slice(0, 20)}...`);

      // Block metadata
      if (stats.timestamp) {
        const timestamp = Number(BigInt(stats.timestamp));
        const date = new Date(timestamp * 1000);
        console.log(`   ⏰ Timestamp: ${date.toISOString()}`);
      }

      if (stats.size) {
        const size = Number(BigInt(stats.size));
        console.log(`   📊 Block Size: ${(size / 1024).toFixed(2)} KB`);
      }

      if (stats.difficulty) {
        console.log(`   ⚡ Difficulty: ${stats.difficulty}`);
      }
    },
    { feed },
  );

  // Example: Watch logs with complete data
  // You can filter by specific contract addresses
  const contractAddress = process.env.CONTRACT_ADDRESS;
  if (contractAddress) {
    console.log(`\n📡 Subscribing to monadLogs for contract: ${contractAddress}...\n`);

    const stopLogs = await sdk.watchLogs(
      { address: contractAddress as `0x${string}` },
      (logs) => {
        logs.forEach((log) => {
          console.log("─".repeat(40));
          console.log(`📝 Log Event ${log.commitState ? `[${log.commitState}]` : "[finalized]"}`);
          console.log(`   Block #${log.blockNumber?.toString() ?? "N/A"}`);
          console.log(`   Block ID: ${log.blockId ?? "N/A"}`);
          console.log(`   Block Hash: ${log.blockHash ?? "N/A"}`);
          console.log(`   Transaction: ${log.transactionHash ?? "N/A"}`);
          console.log(`   Transaction Index: ${log.transactionIndex ?? "N/A"}`);
          console.log(`   Log Index: ${log.logIndex ?? "N/A"}`);
          console.log(`   Address: ${log.address}`);
          console.log(`   Topics: ${log.topics.length}`);
          console.log(`   Removed: ${log.removed ? "YES (reorg!)" : "NO"}`);

          if (log.removed) {
            console.log("   ⚠️  WARNING: This log was removed due to a chain reorganization!");
          }
        });
      },
      { feed },
    );

    // Clean up logs subscription
    setTimeout(
      () => {
        stopLogs();
        console.log("\n✅ Stopped logs monitoring");
      },
      Number(process.env.DURATION_MS || 120000),
    );
  }

  // Periodic summary
  const summaryInterval = setInterval(() => {
    console.log("\n" + "=".repeat(80));
    console.log("📊 GAS STATISTICS SUMMARY");
    console.log("=".repeat(80));
    console.log(`   Total Blocks Processed: ${gasStats.blockCount}`);
    console.log(`   Total Gas Used: ${gasStats.totalGasUsed.toString()}`);
    console.log(`   Average Gas Utilization: ${gasStats.avgGasUtilization.toFixed(2)}%`);
    console.log("=".repeat(80) + "\n");
  }, 30000);

  // Cleanup
  const DURATION_MS = Number(process.env.DURATION_MS || 120000);
  console.log(`\n⏱️  Monitoring for ${DURATION_MS / 1000}s...\n`);

  setTimeout(() => {
    console.log("\n✅ Stopping data monitor...");
    stopBlockStats();
    clearInterval(summaryInterval);
    console.log("✅ Data monitoring stopped\n");
    process.exit(0);
  }, DURATION_MS);
}

main().catch((err) => {
  console.error("❌ Error:", err);
  process.exit(1);
});
