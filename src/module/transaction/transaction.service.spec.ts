import { TransactionService } from './transaction.service.js';
import { Kind, Status } from './transaction.dto.js';
import { vi } from 'vitest';

describe('TransactionService', () => {
  const create = vi
    .fn()
    .mockResolvedValue({ id: '42', status: Status.Pending });
  const send = vi.fn();
  const service = new TransactionService(
    { create } as any,
    { enabled: true, send } as any,
  );
  const dto = { userId: 'A', amount: 20, transactionType: Kind.Transfer };
  it('rejects transfers without a recipient', async () => {
    await expect(service.create(dto)).rejects.toThrow();
    expect(create).not.toHaveBeenCalled();
  });
  it('rejects self transfers', async () => {
    await expect(service.create({ ...dto, recipient: 'A' })).rejects.toThrow();
  });
  it('sends the operation ID to Kafka', async () => {
    const op = await service.create({ ...dto, recipient: 'B' });
    expect(op.status).toBe(Status.Pending);
    expect(send).toHaveBeenCalledWith('transaction.saved', op.id);
  });
});
