import { Module } from 'injets'
import { RoomImager } from './room.imager'
import { EternalAvatarAdapter } from './avatar/eternal'

@Module({
  providers: [EternalAvatarAdapter, RoomImager],
  exports: [EternalAvatarAdapter, RoomImager],
})
export class ImagerModule {}
