import { useEffect, useMemo, useState } from "react";
import "./App.css";

const relationshipGroups = [
  {
    title: "Start here",
    hint: "The owner of this family tree is required before generating.",
    items: [{ key: "you", label: "You", generation: 0, required: true }],
  },
  {
    title: "Parents",
    hint: "Add the direct parent line.",
    items: [
      { key: "father", label: "Father", generation: -1 },
      { key: "mother", label: "Mother", generation: -1 },
    ],
  },
  {
    title: "Grandparents",
    hint: "Add the paternal grandparent line.",
    items: [
      { key: "paternalGrandfather", label: "Paternal Grandfather", generation: -2 },
      { key: "paternalGrandmother", label: "Paternal Grandmother", generation: -2 },
    ],
  },
  {
    title: "Same generation",
    hint: "Husband, wife, brother, and sister appear in one horizontal line.",
    items: [
      { key: "husband", label: "Husband", generation: 0 },
      { key: "wife", label: "Wife", generation: 0 },
      { key: "brother", label: "Brother", generation: 0, multiple: true },
      { key: "sister", label: "Sister", generation: 0, multiple: true },
    ],
  },
  {
    title: "Children",
    hint: "Children are displayed directly below Husband and Wife.",
    items: [
      { key: "son", label: "Son", generation: 1, multiple: true },
      { key: "daughter", label: "Daughter", generation: 1, multiple: true },
      { key: "child", label: "Child", generation: 1, multiple: true },
      { key: "grandchild", label: "Grandchild", generation: 2, multiple: true },
    ],
  },
  {
    title: "Extended family",
    hint: "Optional relatives that make the tree richer.",
    items: [
      { key: "uncle", label: "Uncle", generation: -1, multiple: true },
      { key: "aunt", label: "Aunt", generation: -1, multiple: true },
      { key: "nephew", label: "Nephew", generation: 1, multiple: true },
      { key: "niece", label: "Niece", generation: 1, multiple: true },
    ],
  },
];

const flatRelationships = relationshipGroups.flatMap((group) => group.items);

const emptyMember = {
  name: "",
  dob: "",
  age: "",
  gender: "",
  note: "",
};

const sameLineOrder = ["brother", "husband", "you", "wife", "sister"];

function getRelationship(key) {
  return flatRelationships.find((item) => item.key === key);
}

function getInitials(name) {
  if (!name.trim()) return "?";
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

function calculateAge(dob) {
  if (!dob) return "";

  const birthDate = new Date(dob);
  if (Number.isNaN(birthDate.getTime())) return "";

  const today = new Date();
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDelta = today.getMonth() - birthDate.getMonth();

  if (monthDelta < 0 || (monthDelta === 0 && today.getDate() < birthDate.getDate())) {
    age -= 1;
  }

  return age >= 0 ? String(age) : "";
}

function MemberBox({ member }) {
  return (
    <article className={`member-box relation-${member.relationKey}`} tabIndex="0">
      <div className="avatar">{getInitials(member.name)}</div>
      <strong>{member.name}</strong>
      <span>{member.relationLabel}</span>

      <div className="member-tooltip">
        <p>
          <b>Name:</b> {member.name}
        </p>
        <p>
          <b>DOB:</b> {member.dob || "Not added"}
        </p>
        <p>
          <b>Gender:</b> {member.gender || "Not added"}
        </p>
        <p>
          <b>Age:</b> {member.age || "Not added"}
        </p>
        {member.note && (
          <p>
            <b>Note:</b> {member.note}
          </p>
        )}
      </div>
    </article>
  );
}

function App() {
  const [page, setPage] = useState("home");
  const [membersByRelation, setMembersByRelation] = useState(() => {
    const saved = localStorage.getItem("familyTreeBuilderMembers");
    return saved ? JSON.parse(saved) : {};
  });
  const [activeRelation, setActiveRelation] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyMember);

  useEffect(() => {
    localStorage.setItem("familyTreeBuilderMembers", JSON.stringify(membersByRelation));
  }, [membersByRelation]);

  const allMembers = useMemo(() => {
    return flatRelationships.flatMap((relation) =>
      (membersByRelation[relation.key] || []).map((member) => ({
        ...member,
        relationKey: relation.key,
        relationLabel: relation.label,
        generation: relation.generation,
      }))
    );
  }, [membersByRelation]);

  const youMember = membersByRelation.you?.[0];
  const canGenerate = Boolean(youMember?.name?.trim());

  const grandparentMembers = allMembers.filter((member) =>
    ["paternalGrandfather", "paternalGrandmother"].includes(member.relationKey)
  );

  const parentMembers = allMembers.filter((member) =>
    ["father", "mother"].includes(member.relationKey)
  );

  const extendedElderMembers = allMembers.filter((member) =>
    ["uncle", "aunt"].includes(member.relationKey)
  );

  const sameGenerationMembers = allMembers
    .filter((member) =>
      ["brother", "you", "sister"].includes(member.relationKey)
    )
    .sort(
      (a, b) =>
        sameLineOrder.indexOf(a.relationKey) - sameLineOrder.indexOf(b.relationKey)
    );

  const coupleMembers = allMembers
    .filter((member) => ["husband", "wife"].includes(member.relationKey))
    .sort(
      (a, b) =>
        sameLineOrder.indexOf(a.relationKey) - sameLineOrder.indexOf(b.relationKey)
    );

  const childMembers = allMembers.filter((member) =>
    ["son", "daughter", "child"].includes(member.relationKey)
  );

  const laterRows = useMemo(() => {
    return allMembers
      .filter(
        (member) =>
          member.generation > 0 &&
          !["son", "daughter", "child"].includes(member.relationKey)
      )
      .reduce((rows, member) => {
        const existing = rows.find((row) => row.generation === member.generation);
        if (existing) {
          existing.members.push(member);
        } else {
          rows.push({ generation: member.generation, members: [member] });
        }
        return rows;
      }, [])
      .sort((a, b) => a.generation - b.generation);
  }, [allMembers]);

  const openDialog = (relationKey, member = null) => {
    setActiveRelation(relationKey);
    setEditingId(member?.id || null);
    setForm(
      member
        ? {
            name: member.name,
            dob: member.dob,
            age: member.age,
            gender: member.gender,
            note: member.note,
          }
        : emptyMember
    );
  };

  const closeDialog = () => {
    setActiveRelation(null);
    setEditingId(null);
    setForm(emptyMember);
  };

  const saveMember = (event) => {
    event.preventDefault();

    if (!form.name.trim()) {
      alert("Name is required for every added member.");
      return;
    }

    const relation = getRelationship(activeRelation);
    const member = {
      ...form,
      id: editingId || `${activeRelation}-${Date.now()}`,
      age: calculateAge(form.dob),
    };

    setMembersByRelation((current) => {
      const existing = current[activeRelation] || [];
      const updated = editingId
        ? existing.map((item) => (item.id === editingId ? member : item))
        : relation.multiple
          ? [...existing, member]
          : [member];

      return { ...current, [activeRelation]: updated };
    });

    closeDialog();
  };

  const deleteMember = (relationKey, memberId) => {
    setMembersByRelation((current) => ({
      ...current,
      [relationKey]: (current[relationKey] || []).filter((member) => member.id !== memberId),
    }));
  };

  const updateForm = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({
      ...current,
      [name]: value,
      ...(name === "dob" ? { age: calculateAge(value) } : {}),
    }));
  };

  return (
    <main className="app">
      {page === "home" && (
        <section className="home-screen">
          <div className="home-content">
            <p className="eyebrow">Family Tree Builder</p>
            <h1>Create Your Own Family Tree</h1>
            <p className="home-copy">
              Build a decorated family chart with a clear hierarchy, hover details, and
              relationship-based member entry.
            </p>

            <div className="home-actions">
              <button className="primary-action" onClick={() => setPage("builder")}>
                Create Your Own Family Tree
              </button>
              <button className="ghost-action" onClick={() => setMembersByRelation({})}>
                Start Fresh
              </button>
            </div>

            <div className="recommendations">
              <div>
                <strong>Relationship guided</strong>
                <span>Add parents, paternal grandparents, siblings, couple, and children.</span>
              </div>
              <div>
                <strong>Hierarchical output</strong>
                <span>Parents stay above, same generation stays together, children below.</span>
              </div>
              <div>
                <strong>Hover details</strong>
                <span>Every generated box reveals saved member information.</span>
              </div>
            </div>
          </div>
        </section>
      )}

      {page === "builder" && (
        <section className="builder-screen">
          <header className="screen-header">
            <div>
              <p className="eyebrow">Add member</p>
              <h1>Relationship Details</h1>
            </div>
            <button className="ghost-action compact" onClick={() => setPage("home")}>
              Back
            </button>
          </header>

          <div className="builder-intro">
            <div>
              <h2>Add Member</h2>
              <p>
                Only <strong>You</strong> is mandatory. Add any other relationships you
                want, then generate the tree.
              </p>
            </div>
            <button
              className="primary-action compact"
              disabled={!canGenerate}
              onClick={() => setPage("tree")}
            >
              Generate Family Tree
            </button>
          </div>

          {!canGenerate && (
            <p className="required-note">Please add the mandatory You member first.</p>
          )}

          <div className="relationship-grid">
            {relationshipGroups.map((group) => (
              <section className="relationship-section" key={group.title}>
                <div className="section-heading">
                  <h3>{group.title}</h3>
                  <p>{group.hint}</p>
                </div>

                <div className="relationship-list">
                  {group.items.map((relation) => {
                    const savedMembers = membersByRelation[relation.key] || [];
                    const hasMember = savedMembers.length > 0;

                    return (
                      <article className="relationship-card" key={relation.key}>
                        <div>
                          <span className="relation-label">
                            {relation.label}
                            {relation.required && <em>Mandatory</em>}
                          </span>
                          <span className="relation-count">
                            {hasMember
                              ? `${savedMembers.length} member${savedMembers.length > 1 ? "s" : ""} added`
                              : "No info added"}
                          </span>
                        </div>

                        <button
                          className="small-action"
                          onClick={() => openDialog(relation.key)}
                        >
                          Add Info
                        </button>

                        {hasMember && (
                          <div className="saved-members">
                            {savedMembers.map((member) => (
                              <span className="saved-pill" key={member.id}>
                                {member.name}
                                <button onClick={() => openDialog(relation.key, member)}>
                                  Edit
                                </button>
                                <button onClick={() => deleteMember(relation.key, member.id)}>
                                  Remove
                                </button>
                              </span>
                            ))}
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        </section>
      )}

      {page === "tree" && (
        <section className="tree-screen">
          <header className="screen-header">
            <div>
              <p className="eyebrow">Generated family tree</p>
              <h1>{youMember?.name || "Your"} Family Tree</h1>
            </div>
            <div className="header-actions">
              <button className="ghost-action compact" onClick={() => setPage("builder")}>
                Edit Members
              </button>
              <button className="primary-action compact" onClick={() => setPage("home")}>
                Home
              </button>
            </div>
          </header>

          <div className="tree-canvas">
            {grandparentMembers.length > 0 && (
              <section className="generation-row">
                <h2>Grandfather and Grandmother</h2>
                <div className="member-row">
                  {grandparentMembers.map((member) => (
                    <MemberBox member={member} key={member.id} />
                  ))}
                </div>
              </section>
            )}

            {parentMembers.length > 0 && (
              <section className="generation-row">
                <h2>Father and Mother</h2>
                <div className="member-row">
                  {parentMembers.map((member) => (
                    <MemberBox member={member} key={member.id} />
                  ))}
                </div>
              </section>
            )}

            <section className="generation-row family-core">
              <h2>Same generation</h2>
              <div className="same-generation-line">
                {sameGenerationMembers.map((member) => (
                  <MemberBox member={member} key={member.id} />
                ))}

                <div className="couple-branch">
                  <div className="member-row couple-row">
                    {coupleMembers.map((member) => (
                      <MemberBox member={member} key={member.id} />
                    ))}
                  </div>

                  {childMembers.length > 0 && (
                    <div className="child-branch">
                      <div className="family-connector" aria-hidden="true" />
                      <h2 className="child-heading">Children</h2>
                      <div className="member-row child-row">
                        {childMembers.map((member) => (
                          <MemberBox member={member} key={member.id} />
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </section>

            {extendedElderMembers.length > 0 && (
              <section className="generation-row">
                <h2>Extended elders</h2>
                <div className="member-row">
                  {extendedElderMembers.map((member) => (
                    <MemberBox member={member} key={member.id} />
                  ))}
                </div>
              </section>
            )}

            {laterRows.map((row) => (
              <section className="generation-row" key={row.generation}>
                <h2>{row.generation === 2 ? "Grandchildren" : "Family"}</h2>
                <div className="member-row">
                  {row.members.map((member) => (
                    <MemberBox member={member} key={member.id} />
                  ))}
                </div>
              </section>
            ))}
          </div>
        </section>
      )}

      {activeRelation && (
        <div className="modal-backdrop">
          <form className="member-dialog" onSubmit={saveMember}>
            <div className="dialog-header">
              <div>
                <p className="eyebrow">Member info</p>
                <h2>
                  {editingId ? "Edit" : "Add"} {getRelationship(activeRelation).label}
                </h2>
              </div>
              <button type="button" className="icon-button" onClick={closeDialog}>
                X
              </button>
            </div>

            <label>
              Name *
              <input
                autoFocus
                name="name"
                value={form.name}
                onChange={updateForm}
                placeholder="Enter full name"
              />
            </label>

            <label>
              Date of Birth
              <input name="dob" type="date" value={form.dob} onChange={updateForm} />
            </label>

            <label>
              Gender
              <select name="gender" value={form.gender} onChange={updateForm}>
                <option value="">Select gender</option>
                <option value="Female">Female</option>
                <option value="Male">Male</option>
                <option value="Other">Other</option>
                <option value="Prefer not to say">Prefer not to say</option>
              </select>
            </label>

            <label>
              Age
              <input value={form.age} readOnly placeholder="Auto-filled from DOB" />
            </label>

            <label>
              Notes
              <textarea
                name="note"
                value={form.note}
                onChange={updateForm}
                placeholder="Occupation, city, memory, or other details"
              />
            </label>

            <div className="dialog-actions">
              <button type="button" className="ghost-action compact" onClick={closeDialog}>
                Cancel
              </button>
              <button type="submit" className="primary-action compact">
                Save Member
              </button>
            </div>
          </form>
        </div>
      )}
    </main>
  );
}

export default App;
