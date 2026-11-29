require("@nomicfoundation/hardhat-toolbox");
const path = require("path");
const {
  TASK_COMPILE_SOLIDITY_GET_SOLC_BUILD,
} = require("hardhat/builtin-tasks/task-names");

// The Solidity compiler host is not reachable in this environment, so point
// Hardhat at the solc compiler installed locally from npm instead of letting
// it try to download one. This affects nothing about the contract itself.
subtask(TASK_COMPILE_SOLIDITY_GET_SOLC_BUILD, async (args, hre, runSuper) => {
  if (args.solcVersion === "0.8.24") {
    const compilerPath = path.join(
      __dirname,
      "node_modules",
      "solc",
      "soljson.js"
    );
    return {
      compilerPath,
      isSolcJs: true,
      version: args.solcVersion,
      longVersion: "0.8.24+commit.e11b9ed9",
    };
  }
  return runSuper(args);
});

/**
 * Hardhat config.
 *
 * Network settings read from environment variables so no secrets live in the
 * repo. To deploy to Sepolia testnet, copy .env.example to .env and fill it in.
 * Running the tests needs none of this — they run on the in-memory network.
 *
 * @type import('hardhat/config').HardhatUserConfig
 */
const SEPOLIA_RPC_URL = process.env.SEPOLIA_RPC_URL || "";
const PRIVATE_KEY = process.env.PRIVATE_KEY || "";

module.exports = {
  solidity: {
    version: "0.8.24",
    settings: {
      optimizer: { enabled: true, runs: 200 },
      evmVersion: "cancun",
    },
  },
  networks: {
    // Only used when you explicitly deploy with `--network sepolia`.
    sepolia: {
      url: SEPOLIA_RPC_URL,
      accounts: PRIVATE_KEY ? [PRIVATE_KEY] : [],
    },
  },
};
