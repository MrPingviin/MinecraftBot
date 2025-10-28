const { Bot } = require("mineflayer");
import type { Bot } from "mineflayer";
const {
  pathfinder,
  goals: { GoalNear },
} = require("mineflayer-pathfinder");
import { Movements } from "mineflayer-pathfinder";
import { Vec3 } from "vec3";
import { Sleep } from "./utils";
import { Block } from "prismarine-block";

export class Farming {
  private readonly _bot: Bot;
  private readonly _mover: Movements;

  constructor(bot: Bot) {
    this._bot = bot;
    this.loop = this.loop.bind(this);
    this._mover = new Movements(this._bot);
    this._bot.pathfinder.setMovements(this._mover);
  }

  findBlockToHarvest(distance: number = 2) {
    return this._bot.findBlock({
      point: this.fixBlockToHarvestDiggingTargetingPosition(
        this._bot.entity.position
      ),
      maxDistance: distance,
      matching: (block) => {
        return (
          block &&
          block.type === this._bot.registry.blocksByName.wheat.id &&
          block.metadata === 7
        );
      },
    });
  }

  fixBlockToHarvestDiggingTargetingPosition(targetToFix: Vec3): Vec3 {
    return targetToFix.set(targetToFix.x, targetToFix.y - 0.4, targetToFix.z);
  }

  async loop() {
    try {
      while (1) {
        await this.botInWaterCheckerAndDebugger();
        await Sleep(350);
        const toHarvest = this.findBlockToHarvest();
        if (toHarvest) {
          await this.dig(toHarvest);
        } else {
          this.searchForTargetInWiderArea();
          break;
        }
      }
    } catch (e) {
      console.log(e);
    }

    // No block to harvest. Postpone next loop a bit
    setTimeout(this.loop, 250);
  }

  async botInWaterCheckerAndDebugger(): Promise<void> {
    if (this.isBotInWater()) {
      await this.getBotOutOfWater();
    }
  }

  isBotInWater(): boolean {
    const isBotStandingInWater: Block | null = this._bot.findBlock({
      point: this._bot.entity.position,
      maxDistance: 1,
      matching: (block) => {
        return block && block.type === this._bot.registry.blocksByName.water.id;
      },
    });

    return !!isBotStandingInWater;
  }

  async getBotOutOfWater(): Promise<void> {
    this._bot.pathfinder.setGoal(
      new GoalNear(
        this._bot.entity.position.x + 3,
        this._bot.entity.position.y + 1,
        this._bot.entity.position.z
      )
    );
    await Sleep(350);
    return;
  }

  searchForTargetInWiderArea() {
    const result: Block | null = this.findBlockToHarvest(20);
    Sleep(350);
    if (result) {
      this._bot.pathfinder.setGoal(
        new GoalNear(result.position.x, result.position.y, result.position.z)
      );
    }
  }

  async dig(target: Block) {
    const harvestablePosition = target.position;
    this._bot.pathfinder.setGoal(
      new GoalNear(
        harvestablePosition.x,
        harvestablePosition.y,
        harvestablePosition.z
      )
    );

    await Sleep(350);
    if (this._bot.canDigBlock(target)) {
      await this._bot.dig(target);
      this._bot.stopDigging();
      return;
    }
    return;
  }

  async start(): Promise<void> {
    await this.loop();
  }
}
