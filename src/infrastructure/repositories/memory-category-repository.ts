import { ICategoryRepository } from "../../domain/interfaces/category-repository.interface"

export class MemoryCategoryRepository implements ICategoryRepository {
    constructor(private readonly categoryIds: string[] = []) {}

    async exists(categoryId: string) {
        return this.categoryIds.includes(categoryId)
    }
}
