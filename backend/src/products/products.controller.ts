import {
  Body, Controller, Delete, Get, HttpCode, Param, ParseIntPipe, Patch, Post, Query, Res, UploadedFile, UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { User } from '../database/types';
import type { Response } from 'express';
import { ALL, CurrentUser, Roles, STAFF } from '../common/decorators';
import { zod } from '../common/zod-validation.pipe';
import { excelUploadOptions } from '../shared/upload.service';
import {
  AddStockDto, CreateProductDto, StockCountDto, UpdateProductDto, addStockSchema, createProductSchema, stockCountSchema, updateProductSchema,
} from './products.schemas';
import { ProductsService } from './products.service';

// Every logged-in user can read and add products and add stock; every other change is Admin / Manager only.
// Static routes (low-stock, lookup, export ...) are declared before the ':id' routes.
@Controller('products')
export class ProductsController {
  constructor(private readonly service: ProductsService) {}

  @Get()
  list(@Query() query: Record<string, any>) {
    return this.service.list(query);
  }

  @Get('low-stock')
  @Roles(...STAFF)
  lowStock(@Query() query: Record<string, any>) {
    return this.service.lowStock(query);
  }

  @Get('lookup')
  lookup(@Query() query: Record<string, any>) {
    return this.service.lookup(query.code);
  }

  @Get('export')
  @Roles(...STAFF)
  async export(@Res() res: Response) {
    const wb = await this.service.buildExport();
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename="products.xlsx"');
    await wb.xlsx.write(res);
    res.end();
  }

  @Post('import')
  @HttpCode(200)
  @Roles(...STAFF)
  @UseInterceptors(FileInterceptor('file', excelUploadOptions))
  import(@UploadedFile() file: Express.Multer.File, @CurrentUser() user: User) {
    return this.service.importExcel(file, user);
  }

  @Post('stock-count')
  @HttpCode(200)
  @Roles(...STAFF)
  stockCount(@Body(zod(stockCountSchema)) body: StockCountDto, @CurrentUser() user: User) {
    return this.service.stockCount(body, user);
  }

  @Post()
  @Roles(...ALL)
  create(@Body(zod(createProductSchema)) body: CreateProductDto, @CurrentUser() user: User) {
    return this.service.create(body, user);
  }

  // Only adds; taking stock out or correcting it stays with Admin / Manager (stock-movements)
  @Post(':id/add-stock')
  @HttpCode(200)
  @Roles(...ALL)
  addStock(@Param('id', ParseIntPipe) id: number, @Body(zod(addStockSchema)) body: AddStockDto, @CurrentUser() user: User) {
    return this.service.addStock(id, body, user);
  }

  @Get(':id')
  get(@Param('id', ParseIntPipe) id: number) {
    return this.service.get(id);
  }

  @Patch(':id')
  @Roles(...STAFF)
  update(@Param('id', ParseIntPipe) id: number, @Body(zod(updateProductSchema)) body: UpdateProductDto) {
    return this.service.update(id, body);
  }

  @Delete(':id')
  @Roles(...STAFF)
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.service.remove(id);
  }
}
