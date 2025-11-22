# MonoPulse SDK - New Structure Update

## Overview

This update implements the complete RPC structure for `monadNewHeads` and `monadLogs` based on Monad's actual RPC responses, providing developers with full access to all block header and log fields.

## Changes Summary

### 1. Type Definitions (`src/utils/types.ts`)

#### BlockHeaderEvent

- **Added**: All standard Ethereum block header fields
  - `hash`, `parentHash`, `sha3Uncles`, `miner`, `stateRoot`, `transactionsRoot`, `receiptsRoot`
  - `logsBloom`, `difficulty`, `number`, `gasLimit`, `gasUsed`, `timestamp`
  - `extraData`, `mixHash`, `nonce`, `baseFeePerGas`, `totalDifficulty`, `size`
- **Updated**: Monad-specific fields now required (not optional)
  - `blockId: string | null`
  - `commitState: CommitState | null`
- **Maintained**: Legacy consensus fields for backward compatibility
  - `proposer?: Address | null`
  - `qc?: QuorumCertificate | null`
  - `rawHeader?: Record<string, any>`

#### ProviderLog

- **Added**: Standard log fields
  - `blockHash: Hex | null`
  - `transactionIndex: Hex | null`
  - `logIndex: Hex | null`
  - `removed: boolean`
- **Updated**: Made required fields non-optional
  - `blockNumber: bigint | null`
  - `transactionHash: Hex | null`
  - `blockId: string | null`
  - `commitState: CommitState | null`

### 2. Provider Updates (`src/providers/wsProvider.ts`)

#### onNewBlock Handler

- Maps all fields from `monadNewHeads` RPC response to `BlockHeaderEvent`
- Properly handles both hex string and bigint conversions
- Maintains backward compatibility with legacy QC structure

#### onLogs Handler

- Maps all fields from `monadLogs` RPC response to `ProviderLog`
- Includes transaction context and log positioning
- Handles chain reorganization detection (`removed` field)

### 3. Watcher Updates

#### BlockStatsWatcher (`src/watchers/blockStatsWatcher.ts`)

- Updated `BlockStats` type to match new `BlockHeaderEvent` structure
- Modified proposal tracking to store complete block data
- Updated polling mode to include all required fields with null defaults
- Maintains in-order emission and state progression logic

### 4. MonoPulse SDK (`src/index.ts`)

- **New Method**: `watchLogs(filter, onUpdate, options)`
  - Enables direct log subscription with complete data
  - Supports `monadLogs` (speculative) and `logs` (finalized) feeds
  - Includes chain reorg detection

### 5. Test Updates

#### `tests/watchers.test.ts`

- Updated test assertions to expect new structure
- Added checks for `blockId` and `commitState` fields

#### `tests/speculative.test.ts`

- Updated `MockEventProvider` to create complete `BlockHeaderEvent` objects
- Ensures all required fields are present in test fixtures

### 6. Examples

#### New Example: `examples/monadSpeculativeData.ts`

Comprehensive example demonstrating:

- Complete block header data access (gas usage, state roots, merkle roots)
- Gas statistics tracking and analysis
- Complete log data with transaction context
- Block and log reorg detection
- Building block explorers with full data access

Features:

- Gas utilization tracking and reporting
- Base fee monitoring (EIP-1559)
- State root and merkle root access
- Block size and metadata
- Optional contract-specific log monitoring

#### Updated Examples

All existing examples maintain compatibility while benefiting from the new structure.

### 7. Documentation (`README.md`)

#### New Sections

- **Complete Block Structure**: Detailed table of all block header fields
- **Complete Log Structure**: Detailed table of all log fields
- **Updated TypeScript Types**: Complete interface definitions

#### Enhanced Sections

- **sdk.watchBlockStats**: Updated with complete structure examples
- **sdk.watchLogs**: New method documentation
- **Complete Examples**: Added monadSpeculativeData.ts documentation

## Breaking Changes

⚠️ **Important**: The following fields are now **required** (not optional) in `BlockHeaderEvent`:

- `blockId: string | null` (previously `blockId?: string | null`)
- `commitState: CommitState | null` (previously `commitState?: CommitState | null`)

**Migration**: Update code that creates `BlockHeaderEvent` objects to include all required fields. Existing code that only reads these fields will continue to work.

## Use Cases Enabled

### Block Explorer Development

- Access to complete block headers with all Ethereum standard fields
- Gas usage analysis and optimization
- State root tracking for merkle proofs
- Block size and metadata for analytics

### Transaction & Log Monitoring

- Complete transaction context in logs
- Log ordering and indexing
- Chain reorganization detection
- Event filtering with full context

### Gas Analytics

- Gas limit and usage tracking
- Base fee monitoring (EIP-1559)
- Gas utilization patterns
- Transaction cost optimization

### Consensus & Validator Tracking

- Block proposer identification
- Quorum Certificate (QC) validation
- Consensus state progression
- Validator performance metrics

## Migration Guide

### For Existing Code

If your code creates `BlockHeaderEvent` objects (e.g., in tests):

**Before:**

```ts
const evt: BlockHeaderEvent = {
  blockNumber: 123n,
  hash: "0xabc...",
};
```

**After:**

```ts
const hexNumber = "0x" + 123n.toString(16);
const evt: BlockHeaderEvent = {
  blockId: null,
  commitState: null,
  hash: "0xabc...",
  parentHash: null,
  sha3Uncles: null,
  miner: null,
  stateRoot: null,
  transactionsRoot: null,
  receiptsRoot: null,
  logsBloom: null,
  difficulty: null,
  number: hexNumber as Hex,
  blockNumber: 123n,
  gasLimit: null,
  gasUsed: null,
  timestamp: null,
  extraData: null,
  mixHash: null,
  nonce: null,
  baseFeePerGas: null,
  totalDifficulty: null,
  size: null,
};
```

### For Reading Data

No changes required! The new structure is additive and maintains backward compatibility:

```ts
await sdk.watchBlockStats((stats) => {
  // Existing fields still work
  console.log(stats.blockNumber);
  console.log(stats.commitState);

  // New fields now available
  console.log(stats.gasUsed);
  console.log(stats.baseFeePerGas);
  console.log(stats.miner);
});
```

## Testing

All tests pass with the new structure:

- ✅ Unit tests for watchers
- ✅ Speculative feed tests
- ✅ Type checking
- ✅ Integration tests

Run tests: `npm test`

## Examples

Run the new comprehensive example:

```bash
# Monitor complete block and log data
RPC_URL=wss://monad-testnet.example FEED_MODE=speculative node --loader ts-node/esm examples/monadSpeculativeData.ts

# Monitor specific contract logs
CONTRACT_ADDRESS=0xYourContract RPC_URL=wss://... node --loader ts-node/esm examples/monadSpeculativeData.ts
```

## Benefits

1. **Complete Data Access**: Full access to all Ethereum standard block header fields
2. **Gas Analytics**: Built-in support for gas usage analysis and optimization
3. **Reorg Detection**: `removed` field in logs enables chain reorganization detection
4. **Better Debugging**: Complete log context with transaction and block information
5. **Production Ready**: All fields match actual RPC responses from Monad
6. **Type Safety**: Full TypeScript support with accurate type definitions

## Support

For questions or issues with the new structure:

- Check examples in `examples/monadSpeculativeData.ts`
- Review documentation in `README.md`
- See type definitions in `src/utils/types.ts`
