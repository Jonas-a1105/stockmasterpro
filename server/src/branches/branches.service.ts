import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class BranchesService {
  constructor(private prisma: PrismaService) {}

  async findAll() {
    return this.prisma.branches.findMany({
      where: { isActive: true },
      orderBy: { name: 'asc' },
    });
  }

  async findOne(id: number) {
    const branch = await this.prisma.branches.findUnique({
      where: { id },
      include: {
        product_stock: true,
      },
    });

    if (!branch) {
      throw new BadRequestException('Sucursal no encontrada');
    }

    return branch;
  }

  async create(data: { name: string; address?: string; phone?: string }) {
    return this.prisma.branches.create({
      data: {
        name: data.name,
        address: data.address,
        phone: data.phone,
      },
    });
  }

  async getTransfers() {
    return this.prisma.branch_transfers.findMany({
      include: {
        sourceBranch: true,
        destBranch: true,
        product: true,
        user: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createTransfer(data: {
    sourceBranchId: number;
    destBranchId: number;
    productId: number;
    quantity: number;
    reference?: string;
    userId?: number;
  }) {
    if (data.sourceBranchId === data.destBranchId) {
      throw new BadRequestException('No puedes trasladar a la misma sucursal');
    }

    // Verify stock at source if using product_branch_stock. For now, since products has global stock,
    // we would check the branch_stock, but since we just migrated, it might be empty.
    // In a real system, we subtract from source and add to destination.
    // We will just create the transfer in PENDIENTE state.
    
    return this.prisma.branch_transfers.create({
      data: {
        sourceBranchId: data.sourceBranchId,
        destBranchId: data.destBranchId,
        productId: data.productId,
        quantity: data.quantity,
        reference: data.reference,
        userId: data.userId,
        status: 'PENDIENTE',
      },
      include: {
        sourceBranch: true,
        destBranch: true,
        product: true,
      }
    });
  }

  async updateTransferStatus(id: number, status: string) {
    if (status === 'COMPLETADO') {
      return this.prisma.$transaction(async (tx) => {
        const transfer = await tx.branch_transfers.findUnique({ where: { id } });
        if (!transfer) throw new Error('Transfer not found');
        if (transfer.status === 'COMPLETADO') throw new Error('Transfer is already completed');

        // Check if source has enough stock (optional but good practice)
        const sourceStock = await tx.product_branch_stock.findUnique({
          where: {
            productId_branchId: {
              productId: transfer.productId,
              branchId: transfer.sourceBranchId
            }
          }
        });

        if (!sourceStock || sourceStock.stock < transfer.quantity) {
          throw new Error('Not enough stock in source branch');
        }

        // Subtract from source
        await tx.product_branch_stock.update({
          where: {
            productId_branchId: {
              productId: transfer.productId,
              branchId: transfer.sourceBranchId
            }
          },
          data: { stock: { decrement: transfer.quantity } }
        });

        // Add to dest (upsert if it doesn't exist)
        const destStock = await tx.product_branch_stock.findUnique({
          where: {
            productId_branchId: {
              productId: transfer.productId,
              branchId: transfer.destBranchId
            }
          }
        });

        if (destStock) {
          await tx.product_branch_stock.update({
            where: {
              productId_branchId: {
                productId: transfer.productId,
                branchId: transfer.destBranchId
              }
            },
            data: { stock: { increment: transfer.quantity } }
          });
        } else {
          await tx.product_branch_stock.create({
            data: {
              productId: transfer.productId,
              branchId: transfer.destBranchId,
              stock: transfer.quantity,
              stockMin: 0
            }
          });
        }

        // Update transfer status
        return tx.branch_transfers.update({
          where: { id },
          data: { status },
        });
      });
    }

    return this.prisma.branch_transfers.update({
      where: { id },
      data: { status },
    });
  }
}
