import fs from 'fs';
import path from 'path';
import { pipeline } from 'stream';
import { pick } from 'stream-json/filters/Pick';
import { parser } from 'stream-json/Parser';
import { streamValues } from 'stream-json/streamers/StreamValues';

import { IJsonProcessorConfig, processStream } from '../types';
import { getValueFromJSONChunk } from '../utils';
import { DirectoryProcessor } from './base/directory-processor';

export class JsonProcessor extends DirectoryProcessor {

    protected jsonPath: RegExp | undefined;

    constructor(config: IJsonProcessorConfig) {
        super(config);
        if (config.jsonPath) {
            if (config.jsonPath instanceof RegExp) {
                this.jsonPath = config.jsonPath;
            } else {
                this.jsonPath = new RegExp(config.jsonPath);
            }
        }
    }

    async process(processStream: processStream) {
        for (const file of this.files) {
            const filePath = path.join(this.path, file);
            // pipeline forwards an error from any stage (unreadable file, malformed JSON)
            // to the returned stream, so processStream rejects instead of crashing the process.
            const stream = pipeline(
                fs.createReadStream(filePath),
                parser(),
                pick({ filter: this.jsonPath || '' }),
                streamValues(),
                getValueFromJSONChunk(),
                () => { },
            );

            await processStream(stream, file, filePath);
        };
    }
}
