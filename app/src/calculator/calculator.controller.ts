import { Body, Controller, Post } from '@nestjs/common';
import z from 'zod';
const CalculatorSchema = z.strictObject({
    a: z.number(),
    b: z.number()
})

const CalculatorSchemaReturnable = z.number()
type CalculatorSchemaReturnableType = z.infer<typeof CalculatorSchemaReturnable>

@Controller('calculator')
export class CalculatorController {
    @Post("addition")
    addition(@Body({schema: CalculatorSchema}) {a,b}: { a: number, b: number }): CalculatorSchemaReturnableType {
        return a + b;
    }

    @Post("subtraction")
    subtraction(@Body({schema: CalculatorSchema}) {a,b}: { a: number, b: number }): CalculatorSchemaReturnableType {
        return a - b;
    }

    @Post("multiplication")
    multiplication(@Body({schema: CalculatorSchema}) {a,b}: { a: number, b: number }): CalculatorSchemaReturnableType {
        return a * b;
    }

    @Post("division")
    division(@Body({schema: CalculatorSchema}) {a,b}: { a: number, b: number }): CalculatorSchemaReturnableType {
        if(b === 0) throw new Error("Division by zero is not allowed.");
        return a / b;
    }
}
