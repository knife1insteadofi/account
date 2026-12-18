import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { Kafka, Consumer, Producer, Partitioners } from 'kafkajs';

export const saved = 'transaction.saved';
export const changed = 'balance.changed';

@Injectable()
export class Events implements OnModuleDestroy {
  private producer?: Producer;
  private consumer?: Consumer;
  get enabled() {
    return Boolean(process.env.KAFKA_BROKER);
  }

  async listen(
    groupId: string,
    topic: string,
    handle: (event: { id: string; status?: string }) => Promise<void>,
  ) {
    if (!this.enabled) return;
    const kafka = new Kafka({
      clientId: groupId,
      brokers: [process.env.KAFKA_BROKER!],
    });
    const admin = kafka.admin();
    await admin.connect();
    try {
      await admin.createTopics({
        topics: [{ topic: saved }, { topic: changed }],
        waitForLeaders: true,
      });
    } finally {
      await admin.disconnect();
    }
    this.producer = kafka.producer({
      createPartitioner: Partitioners.DefaultPartitioner,
    });
    await this.producer.connect();
    this.consumer = kafka.consumer({ groupId });
    await this.consumer.connect();
    await this.consumer.subscribe({ topic, fromBeginning: true });
    await this.consumer.run({
      eachMessage: async ({ message }) => {
        if (message.value) await handle(JSON.parse(message.value.toString()));
      },
    });
  }

  async send(topic: string, id: string, status?: string) {
    if (!this.producer) throw new Error('Kafka producer is not ready');
    await this.producer.send({
      topic,
      messages: [{ key: id, value: JSON.stringify({ id, status }) }],
    });
  }
  async onModuleDestroy() {
    await this.consumer?.disconnect();
    await this.producer?.disconnect();
  }
}
