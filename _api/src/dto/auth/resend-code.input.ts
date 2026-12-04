import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class ResendCodeInput {
    @ApiProperty({ description: 'Id of the account that is waiting for verification.' })
    @IsString()
    @IsNotEmpty()
    accountId!: string;
}