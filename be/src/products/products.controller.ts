import {
    Controller,
    Get,
    Param,
    ParseIntPipe,
} from '@nestjs/common';

import { ProductsService } from './products.service';

@Controller('products')
export class ProductsController {
    constructor(
        private readonly productsService: ProductsService,
    ) { }

    @Get(':id')
    async getProductById(
        @Param('id', ParseIntPipe) id: number,
    ) {
        return this.productsService.getProductById(id);
    }
}
