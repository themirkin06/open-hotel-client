import { Ticker } from 'pixi.js'
import Tween from '@tweenjs/tween.js'
import { EternalAvatarAdapter, EternalAvatarInstance } from '../../imager/avatar/eternal'
import { IUserModel } from '../../users/types'
import { RoomEngine } from '../Room.engine'
import { IsoPoint } from '../../../engine/lib/IsoPoint'

export class RoomUser {
  public container: PIXI.Container
  private avatar: EternalAvatarInstance
  private teleTween = new Tween.Tween({ x: 0, y: 0, z: 0 })
  public iso = new IsoPoint()

  constructor(
    public readonly model: IUserModel,
    private readonly room: RoomEngine,
  ) {
    this.iso.set(model.x, model.y, model.z)
  }

  static ticker = new Ticker()

  async initSprite() {
    const { name, look, direction } = this.model
    this.avatar = await this.room.eternalAvatarAdapter.createCharacter(look, direction)
    this.container = this.avatar.container
    this.container.name = `user: ${name}`
    this.setPosition(this.iso)
    this.avatar.setAnimation('idle', direction)
    this.startAnimations()

    return this.container
  }

  startAnimations() {
    RoomUser.ticker.add(this.startAnimationLoop)
  }

  startAnimationLoop = (delta: number) => {
    if (this.avatar) this.avatar.update(delta)
  }

  destroy() {
    RoomUser.ticker.remove(this.startAnimationLoop)
    this.teleTween.stop()
    if (this.avatar) this.avatar.destroy()
  }

  setPosition(position: IsoPoint) {
    this.iso = position
    position.toPoint().copyTo(this.container.position)
    return this
  }

  moveTo(position: IsoPoint) {
    const deltaX = position.x - this.iso.x
    const deltaY = position.y - this.iso.y

    if (deltaX === 0 && deltaY === 0) {
      this.avatar.setAnimation('idle', this.model.direction)
      return this
    }

    const direction = Math.abs(deltaX) >= Math.abs(deltaY)
      ? (deltaX >= 0 ? 2 : 6)
      : (deltaY >= 0 ? 4 : 0)

    this.model.direction = direction
    this.avatar.setAnimation('walk', direction)
    this.teleTween.stop()
    this.teleTween = new Tween.Tween({
      x: this.iso.x,
      y: this.iso.y,
      z: this.iso.z,
    })
      .to({
        x: position.x,
        y: position.y,
        z: position.z,
      }, 400)
      .onUpdate(({ x, y, z }) => {
        this.setPosition(this.iso.set(x, y, z))
      })
      .onComplete(() => this.avatar.setAnimation('idle', this.model.direction))
      .start(undefined)

    return this
  }
}

RoomUser.ticker.maxFPS = 12
RoomUser.ticker.start()
