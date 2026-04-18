const unsupported = () => {
    throw new Error('JAX messages are not supported in the Nectar Hive browser wallet bridge.');
};

export const MsgExecuteContract = {
    fromPartial: unsupported,
    encode: unsupported,
    decode: unsupported
};

export const MsgStoreCode = {
    fromPartial: unsupported,
    encode: unsupported,
    decode: unsupported
};
