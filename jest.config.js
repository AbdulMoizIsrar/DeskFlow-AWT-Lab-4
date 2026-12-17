module.exports = require("next/jest")({ dir: "./" })({
  testEnvironment: "jsdom",
  testMatch: ["**/*.test.tsx"],
});
