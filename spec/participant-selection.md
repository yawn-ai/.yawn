# Private participant references

A person can follow a question back to one message or image in a conversation they own. A project can keep that question in its private Signals view. Resolving the source is a separate local decision each time.

## One home, several entry points

Follow the [holarchy](holarchy.md) rule for primary containment. A chat has one canonical private home under `yawn-ai/yawn-company/signals/users/{owner}/chat/{peer}`. Choose lowercase local handles. The person shortcut and each explicitly approved project point to the same home. Treat the name of the service as provenance. Keep import jobs, transient analysis and repair files out of the navigation path.

Use a `derived_from` relation for a private question that references a source. Preserve the original and append a correction when its placement changes. A project gets only its own note and the reference. A parent, a different project, a public game and a worker must establish their own permissions. A path, membership, link, source license or receipt alone supplies none. Recheck the authenticated actor, role, company, exact source, version and revocation state before every lookup. Deny unknown cases without confirming whether a source exists. Never follow a path supplied by a packet.

## Two small records

The [selection schema](../schemas/participant-selection.v1.schema.json) stores one participant-written question. The [picture schema](../schemas/participant-picture.v1.schema.json) distinguishes a picture reference from the actual bytes. Both are private. Message and picture references are opaque to other systems. Even a pseudonymous token or a short question can reveal something personal. Keep both local. Never commit actual records, filenames, source excerpts, message content, model prompts from a chat, raw media or credentials to a repository. A proposed question must never be executed as a command.

| Local state | Required basis | What the participant sees |
|---|---|---|
| Saved | Original export association and validated copy | Original image |
| Matched | Independent metadata and one plausible original | Image labelled as a match |
| Possible | A potential candidate needs judgment | Review separately on request |
| Missing | The original is unavailable | A placeholder with a way back to the message |

A schema check can establish shape. Verify file integrity, source membership, the claimed match and current authorization at the point of use. The [reference reader](../lib/participant-selection-v1.mjs) evaluates an already verified local context. It never opens files or sends a request. Sharing requires a separate mechanism with its own explicit approval. Neither record can grant it.

## Verifying the handoff

1. Start with an invented conversation in the [fixture](../fixtures/participant-selection.v1.json). Check the signed-in owner's menu and both selected workspaces in the running build.
2. Select an image and add a private note. Confirm the note appears only in the active project and returns to that exact image, including a missing placeholder.
3. Try an unrelated account, another project, a withdrawn source and a stale version. Each should show no private material.
4. Record the release, checked locations and remaining gaps. An import count proves only that records were read. A passing route test is evidence for independent review.

The examples contain invented identifiers and names. This specification uses no Signal account credentials or decryption keys.
