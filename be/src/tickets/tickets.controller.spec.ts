import { Test, TestingModule } from '@nestjs/testing';
import { TicketsController } from './tickets.controller';
import { TicketsService } from './tickets.service';
import type { AuthenticatedUser } from '../auth/current-user.decorator';

describe('TicketsController', () => {
    let controller: TicketsController;

    const mockUser: AuthenticatedUser = {
        userId: 1,
        email: 'test@example.com',
    };

    const mockTicketsService = {
        createTicket: jest.fn(),
        findTicketById: jest.fn(),
    };

    beforeEach(async () => {
        jest.resetAllMocks();

        const module: TestingModule =
            await Test.createTestingModule({
                controllers: [TicketsController],
                providers: [
                    {
                        provide: TicketsService,
                        useValue: mockTicketsService,
                    },
                ],
            }).compile();

        controller = module.get<TicketsController>(
            TicketsController,
        );
    });

    it('controller berhasil dibuat', () => {
        expect(controller).toBeDefined();
    });

    it('berhasil melakukan health check', () => {
        expect(controller.checkHealth()).toEqual({
            message: 'Tickets API is running',
        });
    });

    it('berhasil memanggil service pembuatan tiket', async () => {
        const ticket = {
            id: 1,
            orderId: 1,
            status: 'ACTIVE',
        };

        mockTicketsService.createTicket.mockResolvedValue(ticket);

        const result = await controller.createTicket(
            { orderId: 1 },
            mockUser,
        );

        expect(result).toEqual(ticket);
        expect(mockTicketsService.createTicket)
            .toHaveBeenCalledWith(1, mockUser.userId);
    });

    it('berhasil memanggil service detail tiket', async () => {
        const ticket = {
            id: 1,
            status: 'ACTIVE',
        };

        mockTicketsService.findTicketById.mockResolvedValue(ticket);

        const result = await controller.findTicketById(
            1,
            mockUser,
        );

        expect(result).toEqual(ticket);
        expect(mockTicketsService.findTicketById)
            .toHaveBeenCalledWith(1, mockUser.userId);
    });

    it('berhasil menerima format kode tiket', () => {
        expect(
            controller.testVerify({
                kode: 'RB-TEST-001',
            }),
        ).toEqual({
            message: 'Format kode tiket valid',
            kode: 'RB-TEST-001',
        });
    });
});