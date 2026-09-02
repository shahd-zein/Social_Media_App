import { IChat } from "../../common/interfaces";
import { DatabaseRepository } from "./base.repository";
import { chatModel } from "../models";
import type { FlattenMaps, HydratedDocument, PopulateOptions, ProjectionType, QueryFilter, QueryOptions } from "mongoose";

export class ChatRepository extends DatabaseRepository<IChat> {
  constructor() {
    super(chatModel);
  }




async findOneChat({
  filter,
  projection,
  options,
  page,
  size,
}: {
  filter: QueryFilter<IChat>;
  projection?: ProjectionType<IChat> | null;
  options?: (QueryOptions<IChat> & { lean?: false }) | null;
  page?:string,
  size?:string
}): Promise<HydratedDocument<IChat> | null>;

async findOneChat({
  filter,
  projection,
  options,
  page,
  size
}: {
  filter: QueryFilter<IChat>;
  projection?: ProjectionType<IChat> | null;
  options?: (QueryOptions<IChat> & { lean?: true }) | null;
    page?:string,
  size?:string
}): Promise<null | FlattenMaps<IChat>>;





  async findOneChat({
    filter,
    projection,
    options,
    page="2",
    size="3"
  }: {
    filter: QueryFilter<IChat>;
    projection?: ProjectionType<IChat> | null;
    options?: QueryOptions<IChat> | null;
    page?:string| number,
    size?:string| number,
  }): Promise<HydratedDocument<IChat> | FlattenMaps<IChat> | null> {
    page = parseInt(page as string);
    size = parseInt(size as string);

    const doc = this.model.findOne(filter, {
      messages:{$slice:[-(page * size) , size]}
    });
  
    if (options?.populate) {
      doc.populate(options.populate as PopulateOptions[]);
    }
  
    if (options?.lean) {
      doc.lean(options.lean);
    }
  
    return await doc.exec();
  }
  
}
