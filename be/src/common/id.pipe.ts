import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';

@Injectable()
export class IdPipe implements PipeTransform {
  transform(value: string) {
    const id = Number(value);
    if (!/^\d+$/.test(value) || id < 1 || id > 2147483647) {
      throw new BadRequestException(
        'ID harus berupa bilangan bulat positif yang valid.',
      );
    }
    return id;
  }
}
