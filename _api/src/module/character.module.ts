import { CharacterController } from '@/controller';
import { CharacterService } from '@/service';
import { Module } from '@nestjs/common';


@Module({
    controllers: [CharacterController],
    providers: [CharacterService],
})
export class CharacterModule { }