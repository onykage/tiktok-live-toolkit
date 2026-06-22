import { Client, GatewayIntentBits } from "discord.js";
import { createLogger } from "../util/logger.js";
import { tiktokCommand, handleTiktokCommand } from "./commands/tiktok.js";
import { statsCommand, handleStatsCommand } from "./commands/stats.js";
import { leaderboardCommand, handleLeaderboardCommand } from "./commands/leaderboard.js";

const log = createLogger("discord");

export class DiscordBot {
  constructor({ config, bus, sourceManager }) {
    this.config = config;
    this.bus = bus;
    this.sourceManager = sourceManager;
    this.client = null;
  }

  async start() {
    if (!this.config.discord.enabled) {
      log.info("Discord bot disabled (no DISCORD_TOKEN)");
      return;
    }

    this.client = new Client({ intents: [GatewayIntentBits.Guilds] });

    this.client.once("ready", async () => {
      log.info(`Discord connected as ${this.client.user.tag}`);
      log.info(
        `Invite: https://discord.com/oauth2/authorize?client_id=${encodeURIComponent(this.config.discord.clientId)}&scope=bot%20applications.commands&permissions=84992`,
      );
      try {
        await this.client.application.commands.set([
          tiktokCommand.toJSON(),
          statsCommand.toJSON(),
          leaderboardCommand.toJSON(),
        ]);
        log.info("Slash commands registered");
      } catch (error) {
        log.error("Failed to register commands", error);
      }
    });

    this.client.on("interactionCreate", async (interaction) => {
      if (!interaction.isChatInputCommand()) return;

      try {
        switch (interaction.commandName) {
          case "tiktok":
            await handleTiktokCommand(interaction, {
              sourceManager: this.sourceManager,
              config: this.config,
            });
            break;
          case "stats":
            await handleStatsCommand(interaction);
            break;
          case "leaderboard":
            await handleLeaderboardCommand(interaction);
            break;
        }
      } catch (error) {
        log.error(`Command error: ${interaction.commandName}`, error?.message);
        const reply = { content: "An error occurred processing that command.", ephemeral: true };
        if (interaction.deferred || interaction.replied) {
          await interaction.followUp(reply).catch(() => {});
        } else {
          await interaction.reply(reply).catch(() => {});
        }
      }
    });

    this.client.on("error", (error) => log.error("Discord client error", error?.message));

    await this.client.login(this.config.discord.token);
  }

  async stop() {
    if (this.client) {
      this.client.destroy();
      this.client = null;
    }
  }
}
