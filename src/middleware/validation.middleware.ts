import type { Request, Response, NextFunction } from "express";
import { BadRequestException, MapGraphQLError } from "../common/exceptions";
import type { ZodError, ZodType } from "zod";

type KeyRequestType = keyof Request;
type schemaType = Partial<Record<KeyRequestType, ZodType>>;
type IssuesType = Array<{
  key: KeyRequestType;
  issues: Array<{
    message: string;
    path: (symbol | number | string | undefined | null)[];
  }>;
}>;

export const validation = (schema: schemaType) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const issues: IssuesType = [];

    for (const key of Object.keys(schema) as KeyRequestType[]) {
      if (!schema[key]) continue;

      if (req.file) {
        req.body.file = req.file;
      }
      if (req.files) {
        req.body.files = req.files;
      }

      const validationResult = schema[key].safeParse(req[key]);
      if (!validationResult.success) {
        const error = validationResult.error as ZodError;
        issues.push({
          key,
          issues: error.issues.map((issue) => {
            return { path: issue.path, message: issue.message };
          }),
        });
      }
    }
    if (issues.length) {
      throw new BadRequestException("Invalid Error", { issues });
    }
    next();
  };
};

export const GQLvalidation = async <T>(
  schema: ZodType<T>,
  args: T,
): Promise<boolean> => {
  const validationResult = schema.safeParse(args);
  if (!validationResult.success) {
    throw MapGraphQLError(
      new BadRequestException("validation Error", {
        issues: validationResult.error.issues.map((issue) => {
          return { path: issue.path, message: issue.message };
        }),
      }),
    );
  }
  return true;
};


export const Socketvalidation = async <T>(
  schema: ZodType<T>,
  args: T,
): Promise<boolean> => {
  const validationResult = schema.safeParse(args);

  if (!validationResult.success) {
    throw new BadRequestException("validation Error", {
      issues: validationResult.error.issues.map((issue) => {
        return {
          path: issue.path,
          message: issue.message,
        };
      }),
    });
  }

  return true;
};