import { Global, Module } from "@nestjs/common";
import { DrizzleModule } from "@/db/drizzle.module.js";
import { AccessTokenService } from "@/service/access-token.service";

@Global()
@Module({
    imports: [DrizzleModule],
    providers: [AccessTokenService],
    exports: [AccessTokenService],
})
export class AccessTokenModule { }