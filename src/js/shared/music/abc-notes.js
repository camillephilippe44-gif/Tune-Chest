/** Partition sans numéro ni espaces : pour reconnaître deux partitions identiques. */
export const getNotes = (abc) => (abc || "").replace(/^[XI]:.*$/gm, "").replace(/\s+/g, "");
