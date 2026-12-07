import { Controller, Post, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { badRequest } from '../common/errors';
import { UploadService, imageUploadOptions } from '../shared/upload.service';

// Any logged-in user can upload an image.
@Controller('uploads')
export class UploadsController {
  constructor(private readonly uploads: UploadService) {}

  @Post()
  @UseInterceptors(FileInterceptor('file', imageUploadOptions))
  async upload(@UploadedFile() file: Express.Multer.File) {
    if (!file) throw badRequest('Upload an image in the "file" field');
    return { url: await this.uploads.storeImage(file) };
  }
}
