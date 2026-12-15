import { Module } from 'injets'
import { ApplicationProvider } from './application.provider'

@Module(
  {
    global: true,
    providers: [ApplicationProvider],
    exports: [ApplicationProvider],
  }
)
export class PixiModule {}
