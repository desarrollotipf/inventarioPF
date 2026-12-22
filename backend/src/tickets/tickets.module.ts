import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { TicketsController } from './tickets.controller';
import { TicketsService } from './tickets.service';
import { TicketMailService } from './ticket-mail.service';
import { TicketNotificationsService } from './ticket-notifications.service';

@Module({
  imports: [AuthModule],
  controllers: [TicketsController],
  providers: [TicketsService, TicketMailService, TicketNotificationsService],
  exports: [TicketsService, TicketNotificationsService],
})
export class TicketsModule {}
