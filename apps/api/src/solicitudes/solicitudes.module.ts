import { Module } from '@nestjs/common';
import { SolicitudesController } from './solicitudes.controller';
import { SolicitudesService } from './solicitudes.service';
import { PrismaModule } from '../prisma/prisma.module';
import { KitsModule } from '../kits/kits.module';
import { QuotesModule } from '../quotes/quotes.module';
import { AuditModule } from '../audit/audit.module';

@Module({
  imports: [PrismaModule, KitsModule, QuotesModule, AuditModule],
  controllers: [SolicitudesController],
  providers: [SolicitudesService],
})
export class SolicitudesModule {}
