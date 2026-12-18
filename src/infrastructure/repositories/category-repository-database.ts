import { ICategoryRepository } from "../../domain/interfaces/category-repository.interface"
import { PrismaClient } from "../../generated/prisma/client"

export class CategoryRepositoryDatabase implements ICategoryRepository {
    constructor(private readonly prisma: PrismaClient) {}

    async exists(categoryId: string) {
        const category = await this.prisma.category.findUnique({ where: { id: categoryId } })
        return category !== null
    }
}
