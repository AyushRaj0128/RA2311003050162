import { Log, type LogLevel, type LogPackage } from "@campus/logging-middleware";

export function appLog(level: LogLevel, packageName: LogPackage, message: string) {
  void Log("frontend", level, packageName, message).catch(() => undefined);
}

