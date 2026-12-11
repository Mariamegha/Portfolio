# three.ws 3D Skills

**three.ws 3D Skills is a free set of six Agent Skills that let Claude Code, Codex, Cursor and other coding agents generate textured 3D models (GLB) from text, create rigged avatars, auto-rig a model you already have, find ready-made CC0 3D assets, embed a live 3D avatar on a website, and explain machines as interactive 3D cutaways.**

The crypto-free subset: no wallet, no payments, nothing to fund. Works on any Claude surface.

Generated from the canonical packs in [nirholas/three.ws](https://github.com/nirholas/three.ws)
(`.agents/skills/`), so these folders are always byte-identical to what the platform
itself ships. Every skill follows the [Agent Skills spec](https://agentskills.io/specification):
a `SKILL.md` whose frontmatter `description` is the trigger the model reads when
deciding to load it.

## Install

Any agent runtime that reads the open Agent Skills layout (Claude Code, Codex, Cursor and
others), one command:

```bash
npx skills add nirholas/three-ws-3d-skills
```

In Claude Code, as a plugin:

```
/plugin marketplace add nirholas/three-ws-3d-skills
/plugin install three-ws-3d@three-ws-3d
```

Then start a request in plain language. Skills are model-invoked, so you do not have to
name one, but you can: `/three-ws-3d:anatomy`.

In a Claude app, upload a skill folder under **Project → Skills**. For the Agent SDK,
point its skills directory at `skills/`. Or drop a single folder into any project:

```bash
cp -r skills/anatomy ~/my-project/.claude/skills/
```

## Before you start

| Skill | Account |
| --- | --- |
| `find-3d-assets` | None. The catalog is free and public. |
| `embed-three-ws-avatar` | None to embed. `brain="free"` chat is paid for by the host. |
| `anatomy` | None to publish or view a cutaway. |
| `generate-3d-model` | A free three.ws account. |
| `create-3d-avatar` | A free three.ws account. |
| `rig-a-model` | A free three.ws account. |

Making or rigging a model costs nothing, but it needs an account so every model has an
owner who can find, publish or delete it. Sign in at [three.ws/login](https://three.ws/login),
create a key at [three.ws/dashboard/api-keys](https://three.ws/dashboard/api-keys), and
export it in the shell that starts your agent:

```bash
export THREE_WS_API_KEY='sk_live_...'
```

The skills send it as `Authorization: Bearer $THREE_WS_API_KEY`. To give Claude Code the
MCP tools as well (`forge_free`, `forge_avatar`, `rig_mesh`, `search_catalog`), add the
free studio server to `.mcp.json`:

```json
{
  "mcpServers": {
    "three-ws-studio": {
      "type": "http",
      "url": "https://three.ws/api/mcp-studio",
      "headers": { "Authorization": "Bearer ${THREE_WS_API_KEY}" }
    }
  }
}
```

Clients that sign in with OAuth can use `https://three.ws/api/mcp-studio?auth=oauth` instead
of a key. Full setup: [three.ws/docs/mcp](https://three.ws/docs/mcp).

## Skills

| Skill | What it does and when it loads |
| --- | --- |
| `anatomy` | Explain how a machine works as an interactive isometric 3D cutaway. Use when the user asks how an engine, turbine, reactor, pump, clock, motor or any mechanism works and wants to see it, or types "/anatomy <machine>", for example "/anatomy explain how a big airliner turbofan engine like the A380's makes thrust, interactive". Produces a shareable three.ws link with real moving parts, shader effects (fire, exhaust, plasma, water, steam, sparks, arcs), flows, a section cut, an exploded view and a guided tour. |
| `create-3d-avatar` | Turn a text prompt (or reference image) into a rigged, animation-ready 3D avatar (GLB). Use when you or the user want to create, generate, or make a 3D avatar, character, or humanoid figure that can be posed and animated, for example "make a 3D avatar of a knight", "generate a character I can animate", "create a rigged astronaut". Generates the mesh and adds a humanoid skeleton in one step. Returns a GLB URL plus a pose-studio link. |
| `embed-three-ws-avatar` | Embed a live, animated three.ws 3D avatar in any website with the <agent-3d> web component. Use when you or the user want to embed, integrate, add, or show a 3D avatar, character, or agent on a site or app ("embed a 3D avatar on my site", "add an animated character to my landing page", "integrate three.ws", "put an avatar in my hero section"), wire avatar animations or moods from page code, let users design an avatar in the three.ws Avatar Studio from inside another app, or debug an existing agent-3d embed. |
| `find-3d-assets` | Search thousands of ready-made 3D assets on three.ws (CC0 props and objects, rigged humanoid characters, motion clips) and get paste-ready code or a downloaded file. Use when you or the user need a 3D model, prop, object, character, or animation for a scene, site, game, or app ("I need a 3D chair", "find a rigged character", "is there a wave animation", "add a lamp model to my page"). Free: no account, no API key, no payment. Check here BEFORE generating a model from scratch. |
| `generate-3d-model` | Turn a text prompt into a downloadable, textured 3D model (GLB). Use when you or the user want to generate, create, make, or forge a 3D model, asset, object, mesh, or prop from a text description, for example "make a 3D model of a robot", "generate a GLB of a sword", "I need a 3D chair". Runs on the FREE text→3D lane (free of charge; needs a free three.ws account or API key). Returns a GLB URL plus a browser viewer link. |
| `rig-a-model` | Auto-rig a static 3D GLB model into an animation-ready one. Use when you or the user have an existing GLB and want to rig it, add a skeleton, add bones, make it posable, or make it animatable, for example "rig this model", "add a skeleton to my GLB", "make this character animation-ready". Takes a GLB URL, adds a humanoid skeleton plus skin weights, and returns the rigged GLB URL and a pose-studio link. |

## FAQ

### What are three.ws 3D Skills?

Folders that each hold a `SKILL.md`: instructions an agent loads when a request matches the skill's description. They teach the agent to call the hosted three.ws 3D service (text-to-3D, auto-rigging, the asset catalog, the avatar embed and the cutaway builder) and to hand back working links. There is no local code to run beyond the `curl` calls the skills show.

### Is it free?

Yes. The skills are open source, and the free text-to-3D lane (NVIDIA NIM / Microsoft TRELLIS) costs nothing: three.ws pays the provider cost with its own server-side keys. The lane is shared, so it has per-IP rate limits and a global capacity breaker; the skills tell the agent to honor `retryAfter` and try again. Higher-fidelity paid lanes exist and are described in `skills/generate-3d-model/reference.md`.

### Do I need an account or an API key?

Only to make or rig a model. Searching the asset catalog, embedding an avatar and publishing a cutaway work without one. Without a key, a create or rig call answers `sign_in_required`. See [Before you start](#before-you-start).

### Which agents can use these skills?

Claude Code installs them as a plugin. Any runtime that reads the open Agent Skills layout (Codex, Cursor and others) installs them with `npx skills add`. In a Claude app, upload a skill folder under Project, Skills; with the Agent SDK, point its skills directory at `skills/`.

### What do I get back?

A durable GLB URL (binary glTF 2.0) that imports into Blender, Unity, three.js or any glTF tool, plus a browser link: a viewer for a model, and a pose studio for a rigged avatar. Asset searches return the CDN file and paste-ready code. A cutaway is a permalink at `three.ws/anatomy/<id>`.

### Can it turn a photo into a 3D model?

For characters, yes: `create-3d-avatar` accepts a reference image URL and returns a rigged avatar. The free text-to-3D lane for objects is text only; image and multi-view to 3D for objects run on the art-directed lanes in `skills/generate-3d-model/reference.md`.

### Can it rig any model?

Auto-rigging adds a humanoid skeleton and skin weights, so it needs a roughly humanoid figure: head, torso, two arms, two legs, standing. Props, furniture and vehicles do not rig meaningfully; use them as static GLBs.

### Who can see the models I make?

New models are unlisted. The link works for anyone you share it with, but the model stays out of the public showcase, feeds and search until you publish it from your account, and publishing runs a content check first.

### What license do the catalog assets have?

The objects are CC0. Every catalog item carries its own `license` field, so the agent can report it with the file. Models you generate are saved to your account.

### How do I update?

Run `npx skills add nirholas/three-ws-3d-skills` again, or in Claude Code run `/plugin marketplace update three-ws-3d`.

## Links

- Platform: [three.ws](https://three.ws)
- Docs: [three.ws/docs/agent-skills](https://three.ws/docs/agent-skills)
- MCP servers: [three.ws/docs/mcp](https://three.ws/docs/mcp)
- Source of truth: [nirholas/three.ws](https://github.com/nirholas/three.ws)
- Security: [SECURITY.md](SECURITY.md)

## License

Apache-2.0. See [LICENSE](LICENSE). Each skill's `SKILL.md` also declares a license in its frontmatter (`MIT`).
