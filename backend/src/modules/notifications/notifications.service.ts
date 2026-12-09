import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { Notification } from './entities/notification.entity';

export interface CreateNotificationInput {
  userId: string;
  type: string;
  title: string;
  body: string;
  referenceType?: string;
  referenceId?: string;
}

@Injectable()
export class NotificationsService {
  constructor(
    @InjectRepository(Notification)
    private readonly notificationRepository: Repository<Notification>,
  ) {}

  async createNotification(input: CreateNotificationInput): Promise<Notification> {
    const notification = this.notificationRepository.create({
      userId: input.userId,
      type: input.type,
      title: input.title.slice(0, 200),
      body: input.body,
      referenceType: input.referenceType ?? null,
      referenceId: input.referenceId ?? null,
    });
    return this.notificationRepository.save(notification);
  }

  async listMyNotifications(userId: string, unreadOnly = false, limit = 30) {
    const safeLimit = Math.min(Math.max(limit, 1), 100);

    const [items, unreadCount] = await Promise.all([
      this.notificationRepository.find({
        where: unreadOnly ? { userId, readAt: IsNull() } : { userId },
        order: { createdAt: 'DESC' },
        take: safeLimit,
      }),
      this.notificationRepository.count({
        where: { userId, readAt: IsNull() },
      }),
    ]);

    return {
      items,
      unreadCount,
    };
  }

  async markAsRead(userId: string, notificationId: string) {
    const notification = await this.notificationRepository.findOne({
      where: { id: notificationId, userId },
    });

    if (!notification) {
      throw new NotFoundException({
        code: 'NOT_FOUND',
        message: 'Không tìm thấy thông báo',
      });
    }

    if (!notification.readAt) {
      notification.readAt = new Date();
      await this.notificationRepository.save(notification);
    }

    return notification;
  }

  async markAllAsRead(userId: string) {
    await this.notificationRepository.update(
      { userId, readAt: IsNull() },
      { readAt: new Date() },
    );
    return { markedAllRead: true };
  }
}
