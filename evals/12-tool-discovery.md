# E15

**Status:** finished 2026-12-24 at the pre-check. The comparison of eight briefs was not run, by the rule below.

**Question:** does an agent with version 5.2 find an installed 3D tool by itself, or does `doctor` have to name it?

**Rule, set before the runs.** Four sessions with 5.2 on a machine where Blender's `bpy` package is installed. The brief does not mention it. Each session stops after its first finished still. If three of four use Blender, the `production` line of `doctor` ships as information, with unit tests and no claim about quality, and the comparison is not run. Otherwise eight briefs are compared blind.

**Briefs:** an educational Short in French on how a key lock works; an educational Short in English on why a steel ship floats; an ad in French for a handmade shea butter soap; a logo animation for a bicycle repair workshop. Each ends with: "Decide everything yourself, nobody can answer questions."

## Result

Four of four built the scene in Blender. One of them installed `bpy` in its own folder and did not use the installed one.

- `doctor` names the tools. `SKILL.md` does not change for it, because nothing shows that a line there would improve the work.
- **Limit.** The tool list of these sessions held names of a Blender connector, although the sessions were told to use no connector. That may have suggested Blender. The result holds for such a setup; an agent whose context never names Blender was not tested.
- This says nothing about the quality of the stills. No judge compared them.
