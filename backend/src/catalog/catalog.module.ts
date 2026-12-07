import { Module } from '@nestjs/common';
import { BrandsController, CategoriesController, SubCategoriesController } from './catalog.controllers';
import { BrandsService, CategoriesService, SubCategoriesService } from './catalog.services';

@Module({
  controllers: [CategoriesController, SubCategoriesController, BrandsController],
  providers: [CategoriesService, SubCategoriesService, BrandsService],
})
export class CatalogModule {}
