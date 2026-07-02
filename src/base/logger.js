const moment = require("moment");

const colors = {
  reset: "\x1b[0m",

  timestamp: "\x1b[38;2;122;122;122m",
  message: "\x1b[38;2;216;222;233m",
};

// Background Badge Generator
function badge(bgR, bgG, bgB, text = "255;255;255") {
  return (content) =>
    `\x1b[48;2;${bgR};${bgG};${bgB}m\x1b[38;2;${text}m ${content} \x1b[0m`;
}

const badges = {
  log: badge(47, 111, 214),      // Blue
  ready: badge(15, 163, 127),    // Green
  warn: badge(196, 122, 0),      // Orange
  error: badge(194, 54, 43),     // Red
  debug: badge(107, 107, 107),   // Gray
  cmd: badge(139, 92, 246),      // Purple
  event: badge(234, 179, 8),     // Gold
};

module.exports = class Logger {
  static log(content, type = "log") {
    const timestamp = moment().format("HH:mm:ss");

    const types = {
      log: "LOG",
      warn: "WARN",
      error: "ERROR",
      debug: "DEBUG",
      cmd: "COMMANDS",
      event: "EVENT",
      ready: "READY",
    };

    if (!types[type]) {
      throw new TypeError(
        "Logger type must be either warn, debug, log, ready, cmd, event or error."
      );
    }

    console.log(
      `${colors.timestamp}${timestamp}${colors.reset} ` +
      `${badges[type](types[type])} ` +
      `${colors.message}${content}${colors.reset}`
    );
  }
};