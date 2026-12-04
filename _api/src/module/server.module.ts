import { RageServerController } from '@/controller';
import { RageServerService } from '@/service';
import { Module } from '@nestjs/common';


@Module({
    controllers: [RageServerController],
    providers: [RageServerService],
})
export class RageServerModule { }