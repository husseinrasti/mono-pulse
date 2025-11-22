import dotenv from "dotenv";
import { WsProvider } from "../src/providers/wsProvider.js";

/**
 * Test script to demonstrate monadLogs subscription
 * Shows the WebSocket request format and parsed output structure
 */

async function main() {
  dotenv.config();
  dotenv.config({ path: ".env.local" });

  const rpcUrl = process.env.RPC_URL || process.env.WS_RPC_URL;
  if (!rpcUrl) throw new Error("RPC_URL is required (set it in .env or .env.local)");

  console.log("\n" + "=".repeat(80));
  console.log("🔍 monadLogs Subscription Implementation Details");
  console.log("=".repeat(80));
  console.log(`RPC: ${rpcUrl.slice(0, 40)}...`);
  console.log("=".repeat(80) + "\n");

  console.log("📋 IMPLEMENTATION DETAILS:");
  console.log("─".repeat(80));
  console.log("Function Name:  WsProvider.onLogs()");
  console.log("Location:       src/providers/wsProvider.ts (lines 205-250)");
  console.log("WebSocket Call: eth_subscribe");
  console.log("Parameters:     ['monadLogs', <filter>]");
  console.log("                (or ['logs', <filter>] for finalized feed)");
  console.log("─".repeat(80) + "\n");

  console.log("📝 OUTPUT SHAPE (ProviderLog interface):");
  console.log("─".repeat(80));
  console.log(`{
  address: Address;              // Log emitter contract address
  topics: Hex[];                 // Event topics array
  data: Hex;                     // Event data payload
  blockNumber?: bigint | null;   // Block number containing this log
  transactionHash?: Hex | null;  // Transaction that emitted this log
  
  // Monad speculative execution extensions:
  blockId?: string | null;       // Unique block identifier
  commitState?: CommitState | null;  // "Proposed" | "Voted" | "Finalized" | "Verified"
  
  // Decoded consensus event data (if this is a consensus-related log):
  consensusEvent?: {
    eventType?: "VoteCast" | "BlockFinalized" | "BlockVerified" | "ProposalSubmitted" | null;
    validator?: Address | null;
    blockNumber?: bigint | null;
    blockHash?: Hex | null;
    signature?: Hex | null;
  } | null;
  
  // Preserve raw log for custom parsing:
  rawLog?: Record<string, any>;
}`);
  console.log("─".repeat(80) + "\n");

  console.log("🚀 LIVE DEMO: Subscribing to monadLogs (speculative feed)...");
  console.log("📋 Filter: listening to all logs (no address/topics filter)\n");

  const provider = new WsProvider(rpcUrl);

  let logCount = 0;
  const maxLogs = 3; // Only show first 3 logs for demo

  const unsubscribe = provider.onLogs(
    {}, // Empty filter = all logs
    (logs) => {
      for (const log of logs) {
        if (logCount >= maxLogs) {
          console.log(`\n✅ Captured ${maxLogs} logs, stopping...\n`);
          unsubscribe();
          provider.close();
          process.exit(0);
          return;
        }

        logCount++;
        console.log("═".repeat(80));
        console.log(`📝 LOG #${logCount}`);
        console.log("═".repeat(80));

        console.log("\n🔍 PARSED OUTPUT:");
        console.log("─".repeat(80));
        console.log(`Address:          ${log.address}`);
        console.log(`Topics:           [${log.topics.length} topics]`);
        log.topics.forEach((topic, i) => {
          console.log(`  [${i}] ${topic}`);
        });
        console.log(
          `Data:             ${log.data.slice(0, 66)}${log.data.length > 66 ? "..." : ""}`,
        );
        console.log(`Block Number:     ${log.blockNumber?.toString() ?? "null"}`);
        console.log(`Transaction Hash: ${log.transactionHash ?? "null"}`);
        console.log(`Block ID:         ${log.blockId ?? "null"} (Monad-specific)`);
        console.log(`Commit State:     ${log.commitState ?? "null"} (Monad-specific)`);

        if (log.consensusEvent) {
          console.log(`Consensus Event:  ${log.consensusEvent.eventType ?? "null"}`);
          if (log.consensusEvent.validator) {
            console.log(`  Validator: ${log.consensusEvent.validator}`);
          }
        } else {
          console.log(`Consensus Event:  null`);
        }

        console.log("\n🔍 RAW LOG DATA:");
        console.log("─".repeat(80));
        console.log(JSON.stringify(log.rawLog, null, 2));
        console.log("\n");
      }
    },
    { feed: "speculative" },
  );

  // Timeout after 60 seconds if no logs received
  setTimeout(() => {
    console.log("\n⏱️  Timeout: No logs received in 60s");
    console.log("This might mean there's no activity on the chain.\n");
    unsubscribe();
    provider.close();
    process.exit(0);
  }, 60000);
}

main().catch((err) => {
  console.error("❌ Error:", err);
  process.exit(1);
});
