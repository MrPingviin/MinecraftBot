const { Bot } = require('mineflayer');
import type { Bot } from 'mineflayer';
const { pathfinder, goals: { GoalNear } } = require('mineflayer-pathfinder')
import { Movements } from 'mineflayer-pathfinder';
import { Vec3 } from 'vec3';

export class Farming {
  private readonly _bot: Bot;
  private readonly _mover: Movements

  constructor(bot: Bot) {
    this._bot = bot;
    this.loop = this.loop.bind(this); 
    this._mover = new Movements(this._bot);
    this._bot.pathfinder.setMovements(this._mover);
  }

  findBlockToHarvest() {
    return this._bot.findBlock({
      point: this.fixBlockToHarvestDiggingTargetingPosition(this._bot.entity.position),
      maxDistance: 20,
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
    return targetToFix.set(targetToFix.x, targetToFix.y - 0.2, targetToFix.z)
  }

  async loop () {
  try {
    while (1) {
      const toHarvest = this.findBlockToHarvest()
      if (toHarvest) {
        const harvestablePosition = toHarvest.position;
        this._bot.pathfinder.setGoal(new GoalNear(harvestablePosition.x, harvestablePosition.y, harvestablePosition.z));
        await this._bot.dig(toHarvest)
      } else {
        break
      }
    }
  } catch (e) {
    console.log(e)
  }

  // No block to harvest. Postpone next loop a bit
  setTimeout(this.loop, 1000)
}

 async start(): Promise<void> {
    await this.loop();
 }
}
