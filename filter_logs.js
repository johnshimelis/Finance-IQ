// Simple script to filter console logs for permission debugging
// Run this in your terminal: node filter_logs.js

const readline = require("readline");
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

console.log("🔍 Permission Debug Log Filter");
console.log(
  "Looking for logs containing: PERMISSION DEBUG, BOARD SHARE CREATION"
);
console.log("Press Ctrl+C to exit\n");

rl.on("line", (line) => {
  if (
    line.includes("PERMISSION DEBUG") ||
    line.includes("BOARD SHARE CREATION")
  ) {
    console.log(line);
  }
});

rl.on("close", () => {
  console.log("\nFilter stopped.");
});
