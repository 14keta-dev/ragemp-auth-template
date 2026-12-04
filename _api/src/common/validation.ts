import { BadRequestException, ValidationError, ValidationPipe } from '@nestjs/common';

type FieldError = { field: string; message: string };

function flatten(errors: ValidationError[], parent = ''): FieldError[] {
    return errors.flatMap((e) => {
        const field = parent ? `${parent}.${e.property}` : e.property;
        const own: FieldError[] = [];

        if (e.constraints) {
            own.push({
                field,
                message: e.constraints.whitelistValidation
                    ? 'Unknown field'
                    : Object.values(e.constraints)[0],
            });
        }
        return [...own, ...flatten(e.children ?? [], field)];
    });
}

export const createValidationPipe = () =>
    new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
        stopAtFirstError: true, 
        exceptionFactory: (errors) =>
            new BadRequestException({
                statusCode: 400,
                error: 'Bad Request',
                message: 'Validation failed',
                errors: flatten(errors),
            }),
    });