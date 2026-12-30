# Deciding on a component

Only the maintainer decides. **Merge** puts it live within minutes. **Close** turns it down.

1. **Let the checks run.** GitHub may ask you to approve them the first time someone sends something. Look at **Files changed** first: there should be three files, all in one `community/` folder. If anything else is changed, above all in `.github`, don't approve it.
2. **Try it.** Open the **Check** run, then **Open the preview**. It is the whole site with their component in it. Try it on a phone, with the keyboard, in dark mode.
3. **Read the code.** Merged code runs on mottl.js.org and in other people's projects. The checker catches a lot, but it can't prove that code is safe. If you don't follow a part, ask what it does or have Claude read it.
4. **Decide.** Merge it, ask for a change, or close it with the reason in a line.

To take one down later, delete its folder. The page, the credit and the face go with it.

One setting helps: in the repository's **Settings > Actions > General**, choose **Require approval for all external contributors**. Then no code from outside runs until you have looked.
