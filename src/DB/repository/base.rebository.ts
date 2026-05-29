import type {
  AnyKeys,
  CreateOptions,
  DeleteResult,
  FlattenMaps,
  HydratedDocument,
  Model,
  PopulateOptions,
  ProjectionType,
  QueryFilter,
  QueryOptions,
  ReturnsNewDoc,
  Types,
  UpdateQuery,
  UpdateResult,
  UpdateWithAggregationPipeline
} from "mongoose";
import { mongo } from "mongoose";export abstract class DatabaseRepository<TRawDoc> {
  constructor(protected readonly model: Model<TRawDoc>) {}

  async create({
    data,
  }: {
    data: AnyKeys<TRawDoc> | AnyKeys<TRawDoc>[];
  }): Promise<HydratedDocument<TRawDoc>[]>;

  async create({
    data,
    options,
  }: {
    data: AnyKeys<TRawDoc>[];
    options?: CreateOptions | undefined;
  }): Promise<HydratedDocument<TRawDoc>[]>;

  async create({
    data,
    options,
  }: {
    data: AnyKeys<TRawDoc> | AnyKeys<TRawDoc>[];
    options?: CreateOptions | undefined;
  }): Promise<HydratedDocument<TRawDoc>[] | HydratedDocument<TRawDoc>> {
    return await this.model.create(data as any, options);
  }
  async createOne({
    data,
    options,
  }: {
    data: AnyKeys<TRawDoc>;
    options?: CreateOptions | undefined;
  }): Promise<HydratedDocument<TRawDoc>> {
    const [doc] = await this.create({ data: [data], options });
    return doc as HydratedDocument<TRawDoc>;
  }

  //FINDERS

  async findOne({
    filter,
    projection,
    options,
  }: {
    filter: QueryFilter<TRawDoc>;
    projection: ProjectionType<TRawDoc> | null | undefined;
    options: (QueryOptions<TRawDoc> & { lean: false }) | null | undefined;
  }): Promise<HydratedDocument<TRawDoc> | null>;

  async findOne({
    filter,
    projection,
    options,
  }: {
    filter: QueryFilter<TRawDoc>;
    projection: ProjectionType<TRawDoc> | null | undefined;
    options: (QueryOptions<TRawDoc> & { lean: true }) | null | undefined;
  }): Promise<null | FlattenMaps<TRawDoc>>;

  async findOne({
    filter,
    projection,
    options,
  }: {
    filter: QueryFilter<TRawDoc>;
    projection: ProjectionType<TRawDoc> | null | undefined;
    options: QueryOptions<TRawDoc> | null | undefined;
  }): Promise<any> {
const doc = this.model.findOne(filter, projection);
    if (options?.populate) doc.populate(options.populate as PopulateOptions[]);
    if (options?.lean) doc.lean(options.lean);
    return await doc.exec();
  }

  async find({
    filter,
    projection,
    options,
  }: {
    filter: QueryFilter<TRawDoc>;
    projection: ProjectionType<TRawDoc> | null | undefined;
    options: QueryOptions<TRawDoc> | null | undefined;
  }): Promise<HydratedDocument<TRawDoc>[]> {
const doc = this.model.find(filter, projection);
    if (options?.populate) doc.populate(options.populate as PopulateOptions[]);
    if (options?.lean) doc.lean(options.lean);
    return await doc.exec();
  }


    async findById({
    _id,
    projection,
    options,
  }: {
    _id?: Types.ObjectId;
    projection: ProjectionType<TRawDoc> | null | undefined;
    options: (QueryOptions<TRawDoc> & { lean: true }) | null | undefined;
  }): Promise<null | FlattenMaps<TRawDoc>>;

    async findById({
    _id,
    projection,
    options,
  }: {
    _id?: Types.ObjectId;
    projection: ProjectionType<TRawDoc> | null | undefined;
    options: (QueryOptions<TRawDoc> & { lean: true }) | null | undefined;
  }): Promise<null | FlattenMaps<TRawDoc>>;

  async findById({
    _id,
    projection,
    options,
  }: {
    _id?: Types.ObjectId;
    projection: ProjectionType<TRawDoc> | null | undefined;
    options: QueryOptions<TRawDoc> | null | undefined;
  }): Promise<any> {
const doc = this.model.findById(_id, projection);
    if (options?.populate) doc.populate(options.populate as PopulateOptions[]);
    if (options?.lean) doc.lean(options.lean);
    return await doc.exec();
  }

  async findOneAndUpdate({
  filter,
  update,
  options={new: true}
}: {
  filter: QueryFilter<TRawDoc>
  update: UpdateQuery<TRawDoc> 
options?: QueryOptions<TRawDoc> | & ReturnsNewDoc
}): Promise<HydratedDocument<TRawDoc> | null> {
  return this.model.findOneAndUpdate(filter, {...update, $inc: { __v: 1 } }, options);
}

// UPDATE
async updateOne({
  filter,
  update,
  options,
}: {
  filter: QueryFilter<TRawDoc>;
  update: UpdateQuery<TRawDoc> | UpdateWithAggregationPipeline;
options?: mongo.UpdateOptions;
}): Promise<UpdateResult> {
  return this.model.updateOne(filter,  {...update, $inc: { __v: 1 } }, options);
}

async updateMany({
  filter,
  update,
  options,
}: {
  filter: QueryFilter<TRawDoc>;
  update: UpdateQuery<TRawDoc> | UpdateWithAggregationPipeline;
options?: mongo.UpdateOptions;
}): Promise<UpdateResult> {
  return this.model.updateMany(filter,  {...update, $inc: { __v: 1 } }, options);
}

  async findByIdAndUpdate({
  _id,
  update,
  options={new: true}
}: {
  _id: Types.ObjectId,
  update: UpdateQuery<TRawDoc> 
options?: QueryOptions<TRawDoc> | & ReturnsNewDoc
}): Promise<HydratedDocument<TRawDoc> | null> {
  return this.model.findOneAndUpdate(_id,  {...update, $inc: { __v: 1 } }, options);
}
//DELETE
async deleteOne({
  filter,
}: {
  filter: QueryFilter<TRawDoc>;
}): Promise<DeleteResult> {
  return this.model.deleteOne(filter);
}

async deleteMany({
  filter,
}: {
  filter: QueryFilter<TRawDoc>;

}): Promise<DeleteResult> {
  return this.model.deleteMany(filter);
}

  async findOneAndDelete({
  filter
}: {
  filter: QueryFilter<TRawDoc>

}): Promise<HydratedDocument<TRawDoc> | null> {
  return this.model.findOneAndDelete(filter);
}  

async findByIdAndDelete({
  _id
}: {
  _id: Types.ObjectId,
}): Promise<HydratedDocument<TRawDoc> | null> {
  return this.model.findByIdAndDelete(_id);
}











}
