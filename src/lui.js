/**
	@preserve lui.js web framework
	inspired by react and mithril
	l3p3.de 2026
*/

import {
	DEBUG,
	DEBUG_INTERNAL,
	EXTENDED,
	LEGACY,
	NOEVAL,
	RJS,
	VERBOSE,
} from './flags.js';


/// COMPILATION ///

/**
	type of hook instance
	@enum {number}
*/
const HOOK = {
	HEAD_INSTANCE: /** @type {number} */ ( VERBOSE ? 'HEAD_INSTANCE' : 0),
	HEAD_MAP: /** @type {number} */ ( VERBOSE ? 'HEAD_MAP' : 1),
	HEAD_SUB: /** @type {number} */ ( VERBOSE ? 'HEAD_SUB' : 2),
	EFFECT: /** @type {number} */ ( VERBOSE ? 'EFFECT' : DEBUG ? 3 : 1),
	ASYNC: /** @type {number} */ ( VERBOSE ? 'ASYNC' : DEBUG ? 4 : 2),
	STATE: /** @type {number} */ ( VERBOSE ? 'STATE' : DEBUG ? 5 : 0),
	STATIC: /** @type {number} */ ( VERBOSE ? 'STATIC' : DEBUG ? 6 : 0),
	MAP: /** @type {number} */ ( VERBOSE ? 'MAP' : DEBUG ? 7 : 3),
	MEMO: /** @type {number} */ ( VERBOSE ? 'MEMO' : DEBUG ? 8 : 0),
	PREV: /** @type {number} */ ( VERBOSE ? 'PREV' : DEBUG ? 9 : 0),
	MODEL: /** @type {number} */ ( VERBOSE ? 'MODEL' : DEBUG ? 10 : 0),
	SUB: /** @type {number} */ ( VERBOSE ? 'SUB' : DEBUG ? 11 : 4),
}

/**
	@typedef {{
		htype: HOOK,
		slots: TYPE_SLOTS,
		hslot: TYPE_SLOT,
		hparent: TYPE_SLOTS,
		hinstance: TYPE_INSTANCE,
		deps_comp: ?TYPE_DEPS_COMP,
		deps: !Array,
		unmount: ?function(...?):void,
		hvalue: *,
		getter: function(...?):*,
		list_data: TYPE_LIST,
		item_data: TYPE_LIST_ITEM,
		items_order: !Array<string|number>,
		items_map: !Object<string|number, TYPE_SLOTS>,
	}}
*/
var TYPE_SLOT;

/**
	@typedef {!Array<TYPE_LIST_ITEM>}
*/
var TYPE_LIST;

/**
	@typedef {!Array<TYPE_SLOT>}
*/
var TYPE_SLOTS;

/**
	@typedef {function(!Array, !Array):boolean}
*/
var TYPE_DEPS_COMP;

/**
	@typedef {(function(!Object, !Object):boolean|!Array<string>)}
*/
var TYPE_OBJ_COMP;

/**
	@typedef {function(?TYPE_PROPS):?Array<TYPE_INSTANCE_CALL_OPTIONAL>}
*/
var TYPE_COMPONENT;

/**
	@typedef {{
		component_: TYPE_COMPONENT,
		props: ?TYPE_PROPS,
	}}
*/
var TYPE_INSTANCE_CALL;

/**
	@typedef {TYPE_INSTANCE_CALL|*}
*/
var TYPE_INSTANCE_CALL_OPTIONAL;

/**
	@typedef {{
		icall: TYPE_INSTANCE_CALL,
		props_comp: ?TYPE_OBJ_COMP,
		iparent: ?TYPE_INSTANCE,
		ilevel: number,
		parent_index: number,
		slots: !Array<TYPE_SLOT>,
		childs: ?Array<?TYPE_INSTANCE>,
		dom: ?HTMLElement,
		dom_first: ?HTMLElement,
		dirty: boolean,
		needs_unmount: boolean,
	}}
*/
var TYPE_INSTANCE;


/// STATE ///

/**
	currently rendered instance
	@type {?TYPE_INSTANCE}
*/
let current = null;

/**
	first instance_render call for current instance
	@type {boolean}
*/
let current_first = !current;

/**
	state slots
	@type {?Array<TYPE_SLOT>}
*/
let current_slots = current;

/**
	next state slot pointer
	@type {number}
*/
let current_slots_index = 0;

/**
	relative time of the last render call
	@type {number}
*/
let render_time = 0;

/**
	pending animation frame request or 0
	@type {number}
*/
let rerender_requested = 0;

/**
	no synchronous rerendering?
	@type {boolean}
*/
let rerender_deferred = !current_first;

/**
	instances that should be rerendered in this frame
	@type {!Array<Array<?TYPE_INSTANCE>>}
*/
let render_queue = [];

/**
	instances that should be rerendered in the next frame
	@type {!Array<Array<?TYPE_INSTANCE>>}
*/
let render_queue_next = [];

let requestAnimationFrame_;
let cancelAnimationFrame_;


/// MAPS ///

/**
	descriptor to node cache, symbol "default value"
	@type {!Object<string, HTMLElement>}
*/
const dom_cache = {};

/**
	descriptor to component cache
	@type {!Object<string, TYPE_COMPONENT>}
*/
const component_dom_cache = {};

/**
	functions for set of keys saying if objects are different
	@type {Object<string, TYPE_OBJ_COMP>}
*/
const object_comp_functions = {};

/**
	functions for saying if arrays are different
	@type {Array<TYPE_DEPS_COMP>}
*/
const deps_comp_functions = (
	NOEVAL
	?	[
		current,
		(a, b) => a !== b && a[0] !== b[0],
		(a, b) => a !== b && (a[0] !== b[0] || a[1] !== b[1]),
		(a, b) => a !== b && (a[0] !== b[0] || a[1] !== b[1] || a[2] !== b[2]),
	]
	:	[]
);


/// ALIAS ///

const Array_empty = [];
const Object_empty = {};
const null_ = current;
const undefined_ = void 0;
const true_ = current_first;
const false_ = rerender_deferred;
const regexp_uppercase = /[A-Z]/g;
const Array_ = Array;
const Object_ = Object;
const Object_assign = /** @type {function(!Object, ...(?Object|void)):!Object} */ (
	LEGACY
	?	(
		Object_['assign'] || (
			Object_['assign'] = function(result) {
				for (
					var sources = arguments,
						length = sources.length,
						index = 0,
						item, key;
					++index < length;
				) {
					if (item = sources[index])
					for (key in item) {
						result[key] = item[key];
					}
				}
				return result;
			}
		)
	)
	:	Object_['assign']
);
const Object_keys = /** @type {function(!Object):!Array<string>} */ (
	LEGACY
	?	(
		Object_['keys'] || (
			Object_['keys'] = object => {
				var result = [];
				for (var key in object) {
					result.push(key);
				}
				return result;
			}
		)
	)
	:	Object_['keys']
);
const Object_values = /** @type {function(!Object):!Array<*>} */ (
	LEGACY || RJS
	?	(
		Object_['values'] || (
			Object_['values'] = object => {
				var result = [];
				for (var key in object) {
					result.push(object[key]);
				}
				return result;
			}
		)
	)
	:	Object_['values']
);
const Object_freeze = /** @type {function(!Object):!Object} */ (
	DEBUG && !RJS && !LEGACY
	?	Object_['freeze']
	: DEBUG
	?	Object_['freeze'] || (object => object)
	:	(object => object)
);
const Object_isFrozen = /** @type {function(*):boolean} */ (
	DEBUG && !RJS && !LEGACY
	?	Object_['isFrozen']
	: DEBUG
	?	Object_['isFrozen'] || (value =>
			value === null_ || typeof value !== 'object'
		)
	:	null_
);
const setTimeout_ = setTimeout;
const clearTimeout_ = clearTimeout;
const document_ = document;
export const window_ = window;
const Date_ = (
	LEGACY
	?	Date
	:	window_.performance || Date
);
const flag_style_writable = (
	!LEGACY && !RJS ||
	navigator.userAgent.indexOf('WebKit') < 0
);
DEBUG && (
	Object_freeze(Array_empty),
	Object_freeze(Object_empty)
);


/// DEBUGGING ///

/**
	checks model state, prevents changes
	@type {function(*)}
	@noinline
*/
const state_check = state => (
	state === undefined_ &&
		error('model state must not contain undefined, missing return?'),
	Object_isFrozen(state) || (
		state = /** @type {!Object} */ (state),
		Object_freeze(state).constructor !== Array_&& (
			state.constructor !== Object_ &&
				error('model state must not contain shit like ' + state.constructor.name),
			state = Object_values(state)
		),
		state = /** @type {!Array} */ (state),
		state.forEach(state_check)
	)
)

/**
	tries getting a component name
	@param {TYPE_INSTANCE} component_
	@return {string}
	@noinline
*/
const instance_name_get = ({icall: {component_}}) => (
	component_ === instance_render
	?	'list'
	:	component_['name_'] ||
		component_.name ||
		'?'
)

/**
	gets the current stack
	@return {string}
	@noinline
*/
const stack_get = () => {
	const stack = [];
	let item = EXTENDED ? current_slots : current;
	let index = '';
	if (!EXTENDED && current) stack[0] = '$' + current_slots_index;
	if (EXTENDED && current_slots) {
		stack[0] = '$' + (current_slots_index - 1);
		item = /** @type {TYPE_SLOTS} */ (item);
		while (item[0].htype !== HOOK.HEAD_INSTANCE) {
			stack.unshift(
				item[0].htype === HOOK.HEAD_MAP
				?	`hook_map[${
						typeof item[0].item_data === 'object'
						?	item[0].item_data.id
						:	item[0].item_data
					}]`
				:	'hook_sub'
			);
			item = item[0].hparent;
		}
		item = item[0].hinstance;
	}
	item = /** @type {?TYPE_INSTANCE} */ (item);
	while (item) {
		stack.unshift(
			instance_name_get(item) +
			index
		);
		index = (
			!item.icall.props ||
			item.icall.props.I == null_
			?	':' + item.parent_index
			:	'#' + (
				typeof item.icall.props.I === 'object'
				?	item.icall.props.I.id
				:	item.icall.props.I
			)
		);
		item = item.iparent;
	}
	return (
		stack.join('/') ||
		'-'
	);
}

/**
	wrapper for reuse
	@noinline
*/
const log_raw = (
	LEGACY || RJS
	?	function() {
			window_.console
			?	console.log.apply(console, arguments)
			:	alert([].concat(arguments).join(' '))
		}
	:	(...args) => console.log(...args)
)

/**
	prints message
	@param {string} message
	@param {...*} items
	@noinline
*/
const log = (
	LEGACY || RJS
	?	function (message, items) {
			log_raw.apply(
				null_,
				['lui ' + stack_get() + ':'].concat(arguments)
			)
		}
	:	(message, ...items) => (
			log_raw(
				'lui ' + stack_get() + ': ' + message,
				...items
			)
		)
)

/**
	throws a lui error
	@param {string} message
	@throws {Error}
	@noinline
*/
const error = message => {
	throw(
		new Error('lui: ' + message)
	);
}

/**
	print callback error with cached stack
	@noinline
*/
const callback_error = stack => {
	log_raw('lui ' + stack + ': error in callback');
	current = null_;
};

/**
	catches and logs errors caught in callbacks
	@param {Function} fn
	@param {!Array} args
	@param {string} stack
	@noinline
*/
const callback_wrap = (fn, args, stack) => {
	try {
		return (
			LEGACY || RJS
			?	fn.apply(null_, args)
			:	fn(...args)
		);
	}
	catch (thrown) {
		callback_error(stack);
		throw thrown;
	}
}

/**
	checks for added/removed keys
	@param {Object} a
	@param {Object} b
	@noinline
*/
const assert_keys = (a, b) => {
	a === b ||
	a && b &&
	(
		a = Object_keys(a)
	).length === (
		b = Object_keys(b)
	).length &&
	!deps_comp_n(a, b) ||
		error('object keys mismatch');
}

/**
	ensures hook rules
	@param {?HOOK} type null for generic hook context checks
	@param {boolean} component_ only allowed directly in components
	@param {?Array|void} deps null/undefined when hook has no deps list
	@noinline
*/
const assert_hook = (type, component_, deps) => {
	current_slots ||
		error('hook called outside of hook context');

	deps && (
		deps.constructor !== Array_ &&
			error('deps must be in an array'),
		deps.length === 0 &&
			error('deps must not be empty')
	);

	current_slots = /** @type {!Array<TYPE_SLOT>} */ (current_slots);

	EXTENDED &&
	component_ &&
	current_slots[0].htype !== HOOK.HEAD_INSTANCE &&
		error('hook called outside of component rendering');

	type !== null_ &&
	current_slots_index < current_slots.length && (
		current_slots[current_slots_index].htype !== type &&
			error('inconsistent hook order'),
		current_slots[current_slots_index].deps &&
			assert_hook_deps(
				current_slots[current_slots_index].deps,
				deps
			)
	);
}

/**
	ensures that value does not change between renderings
	@param {*} value
	@param {string} description
	@noinline
*/
const assert_hook_equal = (value, description) => {
	assert_hook(null_, false_, null_);

	value !== hook_prev(value, value) &&
		error(description + ' changed between renderings');
}

/**
	ensures deps rules
	@param {!Array} a
	@param {(?Array|void)} b
	@noinline
*/
const assert_hook_deps = (a, b) => (
	b
	?	a.length !== b.length && error('deps length changed')
	:	a.length > 0 && error('deps presence changed')
)


/// BASICS  ///

/**
	reused code for generating compare functions
	@param {!Array<string>} checks
	@return {TYPE_DEPS_COMP|TYPE_OBJ_COMP}
	@noinline
*/
const comp_generate = checks => (
	new Function('a', 'b',
		`return a!==b&&(${
			checks.join('||')
		})`
	)
)

/**
	gets or generates a compare function for keys, true if different
	@param {!Object} object
	@return {TYPE_OBJ_COMP}
	@noinline
*/
const object_comp_get = object => {
	const key = (
		object = Object_keys(object)
	).join(',');

	return (
		object_comp_functions[key] ||
		(
			DEBUG && (
				object.length === 0 &&
					error('object empty'),
				object.some(key =>
					(
						// checks for all forbidden chars are too heavy
						key.includes('-') ||
						'0123456789'.includes(key.charAt(0))
					) &&
						error('invalid key: ' + key)
				)
			),
			VERBOSE && log('object_comp_get: ' + key),

			object_comp_functions[key] = (
				NOEVAL
				?	object
				:	/** @type {TYPE_OBJ_COMP} */ (
						comp_generate(
							object
							.map(key => `a.${ key }!==b.` + key)
						)
					)
			)
		)
	);
}

/**
	checks for changes from props list, true if different
	@param {Object} a
	@param {Object} b
	@param {!Array<string>} keys
*/
const object_comp_eval = (a, b, keys) => {
	if (a !== b) {
		if (LEGACY || RJS) {
			for (let i = 0, keys_length = keys.length; i < keys_length; ++i)
				if (a[keys[i]] !== b[keys[i]]) return true;
		}
		else {
			for (const key of keys)
				if (a[key] !== b[key]) return true;
		}
	}
	return false;
}

/**
	lists all changed properties
	@param {!Object} a
	@param {!Object} b
	@return {!Array<string>}
*/
const object_diff = (a, b) => (
	DEBUG && assert_keys(a, b),
	a === b
	?	Array_empty
	:	Object_keys(/** @type {!Object} */ (a))
		.filter(key => a[key] !== b[key])
)

/**
	gets or generates a compare function for n-array, true if different
	@param {?Array|void} deps null/undefined means no deps comparison needed
	@return {?TYPE_DEPS_COMP}
	@noinline
*/
const deps_comp_get = deps => (
	deps
	?	(
		DEBUG &&
		deps.length === 0 &&
			error('deps must not be empty'),
		NOEVAL
		?	(
			deps.length < 4
			?	deps_comp_functions[deps.length]
			:	deps_comp_n
		)
		:	(
			deps_comp_functions[deps.length] ||
			(
				VERBOSE && log('deps_comp_get: ' + deps.length),

				deps_comp_functions[deps.length] = /** @type {TYPE_DEPS_COMP} */ (
					comp_generate(
						deps
						.map((_, index) => `a[${ index }]!==b[${ index }]`)
					)
				)
			)
		)
	)
	:	null_
)

/**
	compares n-array, true if different
	@param {!Array} a
	@param {!Array} b
	@return {boolean}
	@noinline
*/
const deps_comp_n = (a, b) => {
	if (a === b) return false;
	for (
		let index = 0, length = a.length;
		index < length;
		++index
	) if (a[index] !== b[index]) return true;
	return false;
}


/// INSTANCES ///

/**
	update current instance
	also used as a symbol for node_map
	@param {?HTMLElement} dom_parent null when instance.dom exists
	@param {?HTMLElement} dom_after the next existing sibling
*/
const instance_render = (dom_parent, dom_after) => {
	const instance = /** @type {TYPE_INSTANCE} */ (current);
	const ilevel = instance.ilevel + 1;
	/**
		currently first contained element
	*/
	let dom_first = dom_after;
	current_slots = instance.slots;
	current_slots_index = EXTENDED ? 1 : 0;

	VERBOSE && log('instance_render ' + (current_first ? 'initial' : 'again'));
	instance.dirty = false_;

	// not node_map?
	if (instance.icall.component_ !== instance_render) {
		/**
			@type {Array<TYPE_INSTANCE_CALL_OPTIONAL>}
		*/
		let child_nodes = null_;

		try {
			child_nodes = (
				DEBUG
				?	(0, instance.icall.component_)(
						instance.icall.props || Object_empty
					)
				:	instance.icall.component_(
						instance.icall.props || Object_empty
					)
			);
		}
		catch (thrown) {
			if (
				DEBUG &&
				thrown !== dom_cache
			) throw thrown;
			if (instance.dirty) return;
		}

		const {dom} = instance;

		DEBUG &&
		!dom &&
		instance.iparent &&
		instance.iparent.icall.component_ === instance_render &&
			error('node_map item components must have a hook_dom');

		DEBUG_INTERNAL &&
		!dom_parent &&
		!instance.dom &&
			error('no dom parent');

		DEBUG &&
		typeof child_nodes !== 'object' &&
			error('components need to return child list or null');

		if (child_nodes) {
			if (dom) {
				dom_parent = dom;
				dom_first = null_;
			}

			let childs_index = child_nodes.length;
			/**
				@type {?TYPE_INSTANCE}
			*/
			let child;
			/**
				@type {TYPE_INSTANCE_CALL_OPTIONAL}
			*/
			let child_call;

			DEBUG && (
				typeof childs_index !== 'number' &&
					error('childs must be returned in a list'),
				childs_index === 0 &&
					error('returned childs list empty'),
				instance.childs &&
				childs_index !== instance.childs.length &&
					error('returned childs count changed')
			);

			const instance_childs = (
				instance.childs ||
				(
					instance.childs = /** @type {Array<?TYPE_INSTANCE>} */ (
						new Array_(childs_index).fill(null_)
					)
				)
			);

			do {
				child = instance_childs[--childs_index];

				if (
					(
						child_call = child_nodes[childs_index]
					) &&
					child_call !== true_
				) {
					child_call = /** @type {TYPE_INSTANCE_CALL} */ (child_call);

					DEBUG && (
						current.ilevel === 0 &&
						child_call.length != null_ &&
							error('root component signature changed, see https://github.com/L3P3/lui/issues/53'),
						!child_call.component_ &&
							error('invalid node type at ' + childs_index),
						child &&
						child.icall.component_ !== child_call.component_ &&
							error('node type changed at ' + childs_index)
					);

					if (
						current_first = !child
					) {
						instance_childs[childs_index] = current = child = {
							icall: child_call,
							props_comp: (
								child_call.props &&
								object_comp_get(child_call.props)
							),
							iparent: instance,
							ilevel,
							parent_index: childs_index,
							slots: [],
							childs: null_,
							dom: null_,
							dom_first: null_,
							dirty: false_,
							needs_unmount: false_,
						};
						if (EXTENDED) current.slots[0] = {
							htype: HOOK.HEAD_INSTANCE,
							hinstance: child,
						};

						instance_render(
							dom_parent,
							dom_first
						);

						child.dom &&
							dom_parent.insertBefore(
								child.dom_first = child.dom,
								dom_first
							);
					}
					else if (
						DEBUG && assert_keys(
							child.icall.props,
							child_call.props
						),
						child_call.props && (
							NOEVAL
							?	object_comp_eval(
									/** @type {!Object} */ (child.icall.props),
									/** @type {!Object} */ (child_call.props),
									/** @type {!Array<string>} */ (child.props_comp)
								)
							:	/** @type {function(!Object, !Object): boolean} */ (child.props_comp)(
									/** @type {!Object} */ (child.icall.props),
									/** @type {!Object} */ (child_call.props)
								)
						)
					) {
						(
							current = child
						).icall = child_call;

						instance_render(
							dom_parent,
							dom_first
						);
					}

					child.dom_first && (
						dom_first = child.dom_first
					);
				}
				else if (child) {
					instance_unmount(child, dom_parent);
					instance_childs[childs_index] = null_;
				}
			}
			while (childs_index > 0);
		}
		else if (instance.childs) {
			VERBOSE && log('discard childs');

			if (dom) dom_parent = dom;
			if (LEGACY || RJS) {
				const childs = instance.childs, childs_length = childs.length;
				for (let i = 0, child; i < childs_length; ++i)
					(
						child = childs[i]
					) && instance_unmount(child, dom_parent);
			}
			else {
				for (const child of instance.childs)
					child &&
						instance_unmount(child, dom_parent);
			}
			instance.childs = null_;
		}

		if (dom) return;
	}
	// node_map?
	else {
		const {
			component_,
			list_data,
			props,
		} = instance.icall.props;

		DEBUG_INTERNAL &&
		!dom_parent &&
			error('no dom parent');

		DEBUG && (
			(
				typeof list_data !== 'object' ||
				!list_data ||
				list_data.constructor !== Array_
			) &&
				error('list_data must be an array'),
			typeof props !== 'object' &&
				error('props must be an object'),
			assert_hook_equal(component_, 'item component'),
			assert_hook_equal(props && Object_keys(props).join(','), 'common props')
		);

		let items_index = list_data.length;
		let props_changed = true_;

		const state = hook_static();

		/**
			map id->item
		*/
		const items_map = {};
		/**
			list of ids in desired order
		*/
		const items_order = [];
		const items_are_objects = (
			items_index > 0 &&
			list_data_index(list_data, items_map, items_order)
		);

		// hook in list_data_index was skipped?
		DEBUG && (
			items_index ||
				hook_static()
		);

		// rerender?
		if (state.item_childs) {
			// fast path if it was and still is empty
			if (
				!(state.items_order_prev.length | items_index)
			) return;

			props_changed = (
				props && (
					NOEVAL
					?	object_comp_eval(
							props,
							state.props_prev,
							state.props_comp
						)
					:	state.props_comp(
							props,
							state.props_prev
						)
				)
			);

			VERBOSE &&
			props_changed &&
				log('props changed', object_diff(state.props_prev, props));

			// remove items
			/** @requireInlining */
			const item_remove_check = key => {
				if (
					LEGACY
					?	items_map[key] === undefined_
					:	!(key in items_map)
				) {
					VERBOSE && log('item remove: ' + key);
					instance_unmount(state.item_childs[key], dom_parent);
					delete state.item_childs[key];
				}
			};
			if (LEGACY || RJS) {
				const items = state.items_order_prev, items_length = items.length;
				for (let i = 0, key; i < items_length; ++i)
					item_remove_check(key = items[i]);
			}
			else {
				for (const key of state.items_order_prev)
					item_remove_check(key);
			}

			state.props_prev = props;
			state.items_order_prev = items_order;
		}
		// initial render?
		else {
			// fast path if empty
			if (items_index === 0) return;

			state.item_childs = {};
			state.item_comp = (
				items_are_objects
				?	object_comp_get(items_map[items_order[0]])
				:	null_
			);
			state.items_order_prev = items_order;
			state.props_comp = (
				state.props_prev = props
			) && object_comp_get(props);
		}

		// for all items
		const childs = instance.childs = new Array_(items_index);

		// (re)render items
		while (items_index > 0) {
			const key = items_order[--items_index];
			let child = state.item_childs[key];
			// create child?
			if (
				current_first = !child
			) {
				VERBOSE &&
					log('item add: ' + key);

				state.item_childs[key] = current = child = {
					icall: {
						component_,
						props: (
							Object_assign({
								I: items_map[key],
							}, props)
						),
					},
					props_comp: null_,
					iparent: instance,
					ilevel,
					parent_index: 0,
					slots: [],
					childs: null_,
					dom: null_,
					dom_first: null_,
					dirty: false_,
					needs_unmount: false_,
				};
				if (EXTENDED) current.slots[0] = {
					htype: HOOK.HEAD_INSTANCE,
					hinstance: child,
				};

				instance_render(null_, null_);

				if (VERBOSE) {
					current = instance;
					current_slots = instance.slots;
				}

				DEBUG &&
				!child.dom &&
					error('node_map item components must have a hook_dom');

				VERBOSE &&
					log('item insert: ' + key);

				dom_parent.insertBefore(child.dom, dom_first);
			}
			// child exists?
			else {
				// child updated?
				if (
					props_changed ||
					items_are_objects && (
						NOEVAL
						?	object_comp_eval(
								items_map[key],
								child.icall.props.I,
								state.item_comp
							)
						:	state.item_comp(
								items_map[key],
								child.icall.props.I
							)
					)
				) {
					(
						current = child
					).icall.props = (
						Object_assign({
							I: items_map[key],
						}, props)
					);

					instance_render(null_, null_);
				}
				// move child?
				if (child.dom.nextSibling !== dom_first) {
					VERBOSE &&
						log('item reinsert: ' + key);

					dom_parent.insertBefore(child.dom, dom_first);
				}
			}

			dom_first = (
				childs[items_index] = child
			).dom;
		}
	}

	instance.dom_first = (
		dom_first !== dom_after
		?	dom_first
		:	null_
	);
}

/**
	unmount an instance
	@param {TYPE_INSTANCE} instance
	@param {?HTMLElement} dom_parent given if there are still dom nodes to be removed
*/
const instance_unmount = (instance, dom_parent) => {
	VERBOSE &&
		log('instance_unmount ' + instance_name_get(instance));

	dom_parent &&
	instance.dom && (
		!LEGACY && !RJS
		?	instance.dom.remove()
		:	dom_parent.removeChild(
				instance.dom
			),
		dom_parent = null_
	);

	if (dom_parent || instance.needs_unmount) {
		if (instance.childs) {
			if (LEGACY || RJS) {
				const childs = instance.childs, childs_length = childs.length;
				for (let i = 0, child; i < childs_length; ++i)
					(
						child = childs[i]
					) && instance_unmount(child, dom_parent);
			}
			else {
				for (const child of instance.childs)
					child &&
						instance_unmount(child, dom_parent);
			}
		}

		instance.needs_unmount &&
			hooks_unmount(instance.slots);
	}

	if (instance.dirty) {
		let index;
		let group;

		(
			!(
				group = render_queue[index = instance.ilevel]
			) || (
				index = group.indexOf(instance)
			) < 0
		) && (
			!(
				group = render_queue_next[index]
			) || (
				index = group.indexOf(instance)
			) < 0
		) || (
			LEGACY
			?	group[index] = null_
			:	group.splice(index, 1)
		);
	}
}

/**
	unmount all hooks in context
	@param {TYPE_SLOTS} slots
*/
const hooks_unmount = slots => {
	let slot, slots_index = slots.length;
	while (slots_index > 1)
	switch (
		(
			slot = slots[--slots_index]
		).htype
	) {
	case HOOK.EFFECT:
		slot.unmount && (
			LEGACY || RJS
			?	slot.unmount.apply(null_, slot.deps)
			: DEBUG
			?	(0, slot.unmount)(...slot.deps)
			:	slot.unmount(...slot.deps)
		);
		break;
	case HOOK.ASYNC:
		slot.deps = Array_empty;
		break;
	case HOOK.MAP:
		EXTENDED &&
			hook_map_unmount(slot);
		break;
	case HOOK.SUB:
		EXTENDED &&
			hooks_unmount(slot.slots);
	default:
	}
}

/**
	generate map and order list from data list
	@param {TYPE_LIST} list_data must not be empty
	@param {!Object<(string|number), TYPE_LIST_ITEM>} items_map
	@param {!Array<(string|number)>} items_order
	@return {boolean} if items are objects, otherwise they are string or number
*/
const list_data_index = (list_data, items_map, items_order) => {
	const items_are_objects = typeof list_data[0] === 'object';

	if (DEBUG) {
		const item_type_ref = hook_static();

		if (!item_type_ref.val) {
			list_data[0] !== null_ &&
			['object', 'string', 'number']
			.includes(
				item_type_ref.val = typeof list_data[0]
			) ||
				error('item type invalid');

			items_are_objects && (
				!['string', 'number']
				.includes(
					item_type_ref.val_id = typeof list_data[0].id
				) &&
					error('item id type invalid'),
				item_type_ref.keys = Object_keys(
					/** @type {!Object} */ (list_data[0])
				).join(',')
			);
		}

		/** @requireInlining */
		const item_check = item => {
			item === null_ &&
				error('item is null');
			typeof item !== item_type_ref.val &&
				error('item type changed');
			items_are_objects && (
				typeof item.id !== item_type_ref.val_id &&
					error('item id type changed'),
				Object_keys(
					/** @type {!Object} */ (item)
				).join(',') !== item_type_ref.keys &&
					error('item keys differ of ' + item.id)
			);
		};
		if (LEGACY || RJS) {
			const list_data_length = list_data.length;
			for (let i = 0, item; i < list_data_length; ++i)
				item_check(
					item = list_data[i]
				);
		}
		else {
			for (const item of list_data)
				item_check(item);
		}
	}

	/** @requireInlining */
	const item_index = item => {
		const key = /** @type {number|string} */ (
			items_are_objects
			?	item.id
			:	item
		);

		DEBUG && (
			LEGACY
			?	items_map[key] !== undefined_
			:	key in items_map
		) &&
			error('item key not unique: ' + key);

		items_map[key] = item;
		items_order.push(key);
	};
	if (LEGACY || RJS) {
		const list_data_length = list_data.length;
		for (let i = 0, item; i < list_data_length; ++i)
			item_index(
				item = list_data[i]
			);
	}
	else {
		for (const item of list_data)
			item_index(item);
	}

	return items_are_objects;
}

/**
	return instance for slots
	@param {TYPE_SLOTS} slots
	@return {TYPE_INSTANCE}
	@noinline
*/
const instance_current_get = slots => {
	while (slots[0].htype !== HOOK.HEAD_INSTANCE) {
		slots = slots[0].hparent;
	}
	return slots[0].hinstance;
}

/**
	dirtify parent hooks and return instance, return null if already dirty
	@param {TYPE_SLOTS} slots
	@return {?TYPE_INSTANCE}
	@noinline
*/
const dirtup = slots => {
	while (slots[0].htype !== HOOK.HEAD_INSTANCE) {
		if (!slots[0].hslot.clean) {
			return null_;
		}
		slots[0].hslot.clean = false_;
		slots = slots[0].hparent;
	}
	return slots[0].hinstance;
}

/**
	request rerendering for subs and instance
	@param {TYPE_SLOTS|?TYPE_INSTANCE} slots
*/
const dirtify_slots = slots => (
	(
		slots = dirtup(/** @type {TYPE_SLOTS} */ (slots))
	) &&
	dirtify_instance(/** @type {TYPE_INSTANCE} */ (slots))
)

/**
	request rerendering for instance
	@param {TYPE_INSTANCE} instance
	@noinline
*/
const dirtify_instance = instance => (
	!instance.dirty && (
		VERBOSE && log('dirtify ' + instance_name_get(instance)),

		instance.dirty = true_,
		render_queue[instance.ilevel]
		?	render_queue[instance.ilevel].push(instance)
		:	render_queue[instance.ilevel] = [instance],

		rerender_deferred ||
			render()
	)
)

/**
	flag instance and parents as needing unmount
	@noinline
*/
const unmountup = () => {
	let instance = current;
	while (instance && !instance.needs_unmount) {
		instance.needs_unmount = true_;
		instance = instance.iparent;
	}
}


/// HOOKS ///

/**
	request rerendering for current instance
*/
export const hook_rerender = () => {
	DEBUG && assert_hook(null_, false_, null_);

	const instance = EXTENDED ? dirtup(/** @type {TYPE_SLOTS} */ (current_slots)) : current;

	if (!EXTENDED || instance) {
		VERBOSE && log('hook_rerender ' + instance_name_get(/** @type {TYPE_INSTANCE} */ (instance))),

		/** @type {TYPE_INSTANCE} */ (instance).dirty = true_,
		render_queue_next[/** @type {TYPE_INSTANCE} */ (instance).ilevel]
		?	render_queue_next[/** @type {TYPE_INSTANCE} */ (instance).ilevel].push(
				/** @type {TYPE_INSTANCE} */ (instance)
			)
		:	render_queue_next[/** @type {TYPE_INSTANCE} */ (instance).ilevel] = [
				/** @type {TYPE_INSTANCE} */ (instance)
			];
	}
}

/**
	interrupts if condition is not met
	@param {boolean=} condition
*/
export const hook_assert = condition => {
	DEBUG && assert_hook(null_, false_, null_);

	if (!condition) throw dom_cache;
}

/**
	call an effect by deps
	@param {function(...?):(void|function(...?):void)} effect
	@param {?Array=} deps
*/
export const hook_effect = (effect, deps) => {
	DEBUG && assert_hook(HOOK.EFFECT, false_, deps);

	// initial?
	if (current_slots_index >= current_slots.length) {
		VERBOSE && log('effect initial', deps);

		(
			(
				current_slots[current_slots_index] = /** @type {TYPE_SLOT} */ ({
					htype: HOOK.EFFECT,
					deps_comp: deps_comp_get(deps),
					deps: deps = deps || Array_empty,
					unmount: null_,
				})
			).unmount = (
				LEGACY || RJS
				?	effect.apply(null_, deps)
				:	effect(...deps)
			) || null_
		) &&
			unmountup();
	}
	// rerender?
	else if (deps) {
		const slot = current_slots[current_slots_index];

		if (
			slot.deps_comp(
				slot.deps,
				deps
			)
		) {
			VERBOSE && log('effect again', deps);

			slot.unmount && (
				LEGACY || RJS
				?	slot.unmount.apply(null_, slot.deps)
				: DEBUG
				?	(0, slot.unmount)(...slot.deps)
				:	slot.unmount(...slot.deps)
			);
			slot.unmount = null_;
			(
				slot.unmount = (
					(
						LEGACY || RJS
						?	effect.apply(
								null_,
								slot.deps = deps
							)
						:	effect(
								...(slot.deps = deps)
							)
					) || null_
				)
			) &&
				unmountup();
		}
	}

	DEBUG &&
	current_slots[current_slots_index].unmount && (
		VERBOSE &&
			log('unmount function', current_slots[current_slots_index].unmount),
		current_slots[current_slots_index].unmount.then &&
			error('effect function must be synchronous'),
		typeof current_slots[current_slots_index].unmount !== 'function' &&
			error('effect function may only return unmount function')
	);

	++current_slots_index;
}

/**
	request value by deps
	@param {function(...?):Promise} getter
	@param {?Array=} deps
	@param {*=} fallback
	@return {*}
*/
export const hook_async = (getter, deps, fallback) => {
	DEBUG && assert_hook(HOOK.ASYNC, false_, deps);

	/**
		@type {TYPE_SLOT}
	*/
	let slot;

	const stack = DEBUG ? stack_get() : '';

	if (
		(
			current_slots_index < current_slots.length
			?	(
				slot = /** @type {TYPE_SLOT} */ (
					current_slots[current_slots_index++]
				),
				false_
			)
			:	(
				unmountup(),
				current_slots[current_slots_index++] = slot = /** @type {TYPE_SLOT} */ ({
					htype: HOOK.ASYNC,
					deps_comp: deps_comp_get(deps),
					deps: deps || Array_empty,
					hvalue: null_,
				})
			)
		) ||
		deps && slot.deps_comp(slot.deps, deps) && (
			slot.deps = deps
		)
	) {
		VERBOSE && log('async start', deps);

		fallback !== undefined_ && (
			slot.hvalue = fallback
		);

		const current_ = /** @type {TYPE_INSTANCE} */ (current);
		const current_slots_ = /** @type {TYPE_SLOTS} */ (current_slots);
		const promise = (
			LEGACY || RJS
			?	getter.apply(null_, slot.deps)
			:	getter(...slot.deps)
		)
		.then(value => (
			VERBOSE && log('async end ' + instance_name_get(
				EXTENDED
				?	instance_current_get(current_slots_)
				:	current_
			), value),

			(
				slot.hvalue !== value &&
				slot.deps === deps
			) && (
				slot.hvalue = value,
				EXTENDED
				?	dirtify_slots(current_slots_)
				:	dirtify_instance(current_)
			)
		));
		DEBUG &&
			promise.catch(thrown => {
				callback_error(stack);
				throw thrown;
			});
	}

	return slot.hvalue;
}

/**
	get persistent state
	@param {*} initial
	@return {!Array}
*/
export const hook_state = initial => {
	DEBUG && assert_hook(HOOK.STATE, false_, null_);

	if (current_slots_index < current_slots.length) {
		return /** @type {!Array} */ (current_slots[current_slots_index++].hvalue);
	}

	const current_ = /** @type {TYPE_INSTANCE} */ (current);
	const current_slots_ = /** @type {TYPE_SLOTS} */ (current_slots);
	const slot = [
		initial,
		value => {
			VERBOSE && log('state set ' + instance_name_get(
				EXTENDED ? instance_current_get(current_slots_) : current_
			), value);

			if (slot[0] !== value) {
				slot[0] = value;
				EXTENDED ? dirtify_slots(current_slots_) : dirtify_instance(current_);
				if (
					EXTENDED
					?	current_slots === current_slots_
					:	current === current_
				) throw dom_cache;
			}
			return value;
		},
		() => slot[0]
	];
	current_slots[current_slots_index++] = /** @type {TYPE_SLOT} */ ({
		htype: HOOK.STATE,
		hvalue: slot,
	});
	return slot;
}

/**
	get persistent constant
	@param {*=} value
	@return {*}
*/
export const hook_static = value => (
	DEBUG && assert_hook(HOOK.STATIC, false_, null_),

	(
		current_slots_index < current_slots.length
		?	current_slots[current_slots_index++]
		:	(
			current_slots[current_slots_index++] = /** @type {TYPE_SLOT} */ ({
				htype: HOOK.STATIC,
				hvalue: value === undefined_ ? {} : value,
			})
		)
	).hvalue
)

/**
	generate value on deps
	@param {function(...?):*} getter
	@param {?Array=} deps
	@return {*}
*/
export const hook_memo = (getter, deps) => (
	DEBUG && assert_hook(HOOK.MEMO, false_, deps),

	current_slots_index >= current_slots.length
	// initial?
	?	(
		VERBOSE && log('memo initial', deps),

		current_slots[current_slots_index++] = /** @type {TYPE_SLOT} */ ({
			htype: HOOK.MEMO,
			deps_comp: deps_comp_get(deps),
			deps: deps = deps || Array_empty,
			hvalue: (
				LEGACY || RJS
				?	getter.apply(null_, deps)
				:	getter(...deps)
			),
		})
	).hvalue
	// rerender?
	:	(
		(
			deps &&
			(current_slots[current_slots_index].deps_comp)(
				current_slots[current_slots_index].deps,
				deps
			)
		)
		// regenerate?
		?	(
			VERBOSE && log('memo again', deps),

			current_slots[current_slots_index].hvalue = (
				LEGACY || RJS
				?	getter.apply(
						null_,
						current_slots[current_slots_index++].deps = deps
					)
				:	getter(
						...(
							current_slots[current_slots_index++].deps = deps
						)
					)
			)
		)
		// do nothing?
		:	current_slots[current_slots_index++].hvalue
	)
)

/**
	get value from previous rendering
	@param {*} value
	@param {*=} initial
	@return {*}
*/
export const hook_prev = (value, initial) => (
	DEBUG && assert_hook(HOOK.PREV, false_, null_),

	current_slots_index < current_slots.length
	?	(
		initial = current_slots[current_slots_index].hvalue,
		current_slots[current_slots_index++].hvalue = value
	)
	:	(
		current_slots[current_slots_index++] = /** @type {TYPE_SLOT} */ ({
			htype: HOOK.PREV,
			hvalue: value,
		})
	),

	initial
)

/**
	returns stable callback
	@param {function():*} callback
	@param {!Array} deps
	@return {function():*}
*/
export const hook_callback = (callback, deps) => {
	const stack = (
		DEBUG &&
		current_slots_index >= current_slots.length
		?	stack_get()
		:	''
	);

	DEBUG &&
	!(deps?.length) &&
		error('deps required, use hook_static instead');

	const state = hook_static();

	DEBUG &&
	state.deps &&
		assert_hook_deps(state.deps, deps);

	state.deps = deps;
	return (
		state.callback || (
			state.callback = (
				LEGACY || RJS
				?	function() {
						return (
							DEBUG
							?	callback_wrap(
									callback,
									state.deps.concat(arguments),
									stack
								)
							:	callback.apply(
									null_,
									state.deps.concat(arguments)
								)
						);
					}
				:	(...args) => (
						DEBUG
						?	callback_wrap(
								callback,
								[...state.deps, ...args],
								stack
							)
						:	callback(...state.deps, ...args)
					)
			)
		)
	);
}

/**
	used for the hook_delay
	@param {number} delay
	@param {function(boolean):void} expired_set
	@return {function():void}
*/
const hook_delay_effect = (delay, expired_set) => (
	delay = (
		LEGACY
		?	setTimeout_
		:	setTimeout
	)(
		() => expired_set(true_),
		delay
	),

	() => (
		LEGACY
		?	clearTimeout_
		:	clearTimeout
	)(delay)
)

/**
	wait until it turns true
	@param {number} delay in ms
	@return {boolean}
*/
export const hook_delay = delay => {
	const state = hook_state(false_);
	hook_effect(
		hook_delay_effect,
		[delay, state[1]]
	);
	return state[0];
}

/**
	dynamic hook block
	@param {function(...?):*} getter
	@param {?Array=} deps
	@return {*}
*/
export const hook_sub = (getter, deps) => {
	DEBUG && assert_hook(HOOK.SUB, false_, deps);

	/**
		@type {?TYPE_SLOT}
	*/
	let slot = null_;

	// rerender?
	if (current_slots_index < current_slots.length) {
		// had another getter before?
		if (
			(
				slot = /** @type {TYPE_SLOT} */ (current_slots[current_slots_index])
			).getter !== getter
		) {
			VERBOSE && log('sub getter change', deps);
			hooks_unmount(slot.slots);
			slot = null_;
		}
		// not dirty and same deps?
		else if (
			slot.clean &&
			!(
				deps &&
				slot.deps_comp(
					slot.deps,
					deps
				)
			)
		) {
			++current_slots_index;
			return slot.hvalue;
		}
		// dirty or deps change?
		else {
			VERBOSE && log(slot.clean ? 'sub deps change' : 'sub dirty', deps);

			deps && (
				slot.deps = deps
			);
			slot.clean = true_;
		}
	}
	// initial?
	else if (VERBOSE) {
		log('sub initial', deps);
	}

	// context push
	const current_first_before = current_first;
	const current_slots_before = current_slots;
	const current_slots_index_before = current_slots_index;

	// initial?
	if (
		current_first = !slot
	) {
		(
			current_slots[current_slots_index] = slot = /** @type {TYPE_SLOT} */ ({
				htype: HOOK.SUB,
				deps_comp: deps_comp_get(deps),
				deps: deps || Array_empty,
				hvalue: null_,
				getter: getter,
				clean: true_,
				slots: [],
			})
		).slots[0] = /** @type {TYPE_SLOT} */ ({
			htype: HOOK.HEAD_SUB,
			hparent: current_slots,
			hslot: slot,
		});
	}

	current_slots = slot.slots;
	current_slots_index = 1;

	try {
		slot.hvalue = (
			LEGACY || RJS
			?	getter.apply(null_, slot.deps)
			:	getter(...slot.deps)
		);
	}
	catch (thrown) {
		if (
			DEBUG &&
			thrown !== dom_cache ||
			current.dirty
		) throw thrown;
	}

	// context pop
	current_first = current_first_before;
	current_slots = current_slots_before;
	current_slots_index = current_slots_index_before + 1;

	return slot.hvalue;
}

/**
	dynamic hook blocks for each item
	@param {function(...?):*} getter
	@param {TYPE_LIST} list_data
	@param {?Array=} deps
	@return {!Array}
*/
export const hook_map = (getter, list_data, deps) => {
	DEBUG && assert_hook(HOOK.MAP, false_, deps);

	let slot = null_;
	let dirty = true_;

	// rerender?
	if (current_slots_index < current_slots.length) {
		if (
			(
				slot = /** @type {TYPE_SLOT} */ (current_slots[current_slots_index])
			).getter !== getter
		) {
			VERBOSE && log('map getter change', deps);
			hook_map_unmount(slot);
			slot = null_;
		}
		else if (
			slot.clean &&
			!(
				deps &&
				slot.deps_comp(
					slot.deps,
					deps
				)
			)
		) {
			if (list_data === slot.list_data) {
				++current_slots_index;
				return /** @type {!Array} */ (slot.hvalue);
			}
			VERBOSE && log('map data change', list_data);
			dirty = false_;
		}
		else {
			VERBOSE && (
				slot.clean
				?	log('map deps change', deps)
				:	log('map dirty')
			);
			slot.deps = deps || Array_empty;
			slot.clean = true_;
		}
	}
	// initial?
	else {
		VERBOSE && log('map initial', deps);
	}

	// context push
	const current_first_before = current_first;
	const current_slots_before = current_slots;
	const current_slots_index_before = ++current_slots_index;

	/**
		map id->item
	*/
	const items_data_map = {};
	/**
		list of ids in desired order
	*/
	const items_order = [];
	const items_are_objects = (
		list_data.length > 0 &&
		list_data_index(list_data, items_data_map, items_order)
	);

	// hook in list_data_index was skipped?
	DEBUG && (
		list_data.length ||
			hook_static()
	);

	// initial?
	if (!slot) {
		current_slots[current_slots_index_before - 1] = slot = /** @type {TYPE_SLOT} */ ({
			htype: HOOK.MAP,
			deps_comp: deps_comp_get(deps),
			deps: deps || Array_empty,
			hvalue: [],
			clean: true_,
			getter: getter,
			item_comp: items_are_objects ? object_comp_get(
				/** @type {!Object} */ (list_data[0])
			) : null_,
			items_order: [],
			items_map: {},
			list_data: list_data,
		});
	}
	// rerender?
	else {
		slot.hvalue = [];

		if (slot.list_data !== list_data) {
			slot.list_data = list_data;
			// remove items
			if (LEGACY || RJS) {
				const items = slot.items_order, items_length = items.length;
				for (let i = 0, key; i < items_length; ++i) {
					if (
						LEGACY
						?	items_data_map[
								key = items[i]
							] !== undefined_
						:	(
								key = items[i]
							) in items_data_map
					) continue;
					key = /** @type {string} */ (key);
					VERBOSE && log('map item remove: ' + key);
					hooks_unmount(slot.items_map[key]);
					delete slot.items_map[key];
				}
			}
			else {
				for (const key of slot.items_order) {
					if (key in items_data_map) continue;
					VERBOSE && log('map item remove: ' + key);
					hooks_unmount(slot.items_map[key]);
					delete slot.items_map[key];
				}
			}
		}
	}

	// run/rerun all items
	/** @requireInlining */
	const item_render = key => {
		let slots = slot.items_map[key];
		if (
			current_first = !slots
		) {
			VERBOSE && log('map item add: ' + key);

			slot.items_map[key] = slots = [/** @type {TYPE_SLOT} */ ({
				htype: HOOK.HEAD_MAP,
				hparent: current_slots_before,
				hslot: slot,
				item_data: null_,
				hvalue: null_,
			})];
		}

		slots = /** @type {TYPE_SLOTS} */ (slots);

		if (
			dirty ||
			current_first || (
				items_are_objects
				?	(
					NOEVAL
					?	object_comp_eval(
							items_data_map[key],
							/** @type {!Object} */ (slots[0].item_data),
							/** @type {!Array<string>} */ (slot.item_comp)
						)
					:	/** @type {function(!Object, !Object): boolean} */ (slot.item_comp)(
							items_data_map[key],
							/** @type {!Object} */ (slots[0].item_data)
						)
					)
				:	items_data_map[key] !== slots[0].item_data
			)
		) {
			current_slots = slots;
			current_slots_index = 1;

			try {
				slots[0].hvalue = (
					LEGACY || RJS
					?	getter.apply(
							null_,
							[
								slots[0].item_data = items_data_map[key]
							].concat(slot.deps)
						)
					:	getter(
							slots[0].item_data = items_data_map[key],
							...slot.deps
						)
				);
			}
			catch (thrown) {
				if (
					DEBUG &&
					thrown !== dom_cache ||
					current.dirty
				) throw thrown;
			}

			DEBUG && (
				current_slots = current_slots_before
			);
		}
		slot.hvalue.push(slots[0].hvalue);
	};
	if (LEGACY || RJS) {
		const items_order_length = items_order.length;
		for (let i = 0, key; i < items_order_length; ++i)
			item_render(
				key = items_order[i]
			);
	}
	else {
		for (const key of items_order)
			item_render(key);
	}

	// context pop
	current_first = current_first_before;
	current_slots = current_slots_before;
	current_slots_index = current_slots_index_before;

	slot.items_order = items_order;
	return slot.hvalue;
}

/**
	unmount all contained hooks
	@param {TYPE_SLOT} slot
	@noinline
*/
const hook_map_unmount = slot => {
	if (LEGACY || RJS) {
		const items = slot.items_order, items_length = items.length;
		for (let i = 0; i < items_length; ++i)
			hooks_unmount(
				slot.items_map[
					items[i]
				]
			);
	}
	else {
		for (const key of slot.items_order)
			hooks_unmount(slot.items_map[key]);
	}
}

/**
	parameters for current transition
	@param {number} goal
	@param {number} delay
	@param {{goal: number}} state
*/
const hook_transition_memo = (goal, delay, state) => ({
	value_start: state.goal,
	value_end: goal,
	time_start: render_time,
	time_end: (
		current_first
		?	render_time
		:	render_time + delay
	)
})

/**
	smooth transition
	@param {number} goal
	@param {number} delay in ms
	@return {number}
*/
export const hook_transition = (goal, delay) => {
	const state = hook_static({goal});
	const transition = hook_memo(
		hook_transition_memo,
		[goal, delay, state]
	);

	return (
		state.goal = (
			transition.time_end <= render_time
			?	transition.value_end
			:	(
				hook_rerender(),
				transition.time_start === render_time
				?	transition.value_start
				:	transition.value_start +
					(transition.value_end - transition.value_start) *
					(render_time - transition.time_start) /
					(transition.time_end - transition.time_start)
			)
		)
	);
}

/**
	get all changed properties
	@param {!Object} object
	@return {!Array<string>} keys
*/
export const hook_object_changes = object => {
	DEBUG && (
		typeof object === 'object' &&
		object ||
			error('object required')
	);
	const prev = hook_prev(object, null_);
	return (
		prev
		?	object_diff(/** @type {!Object} */ (prev), object)
		:	Object_keys(object)
	);
}

/**
	get persistent state with custom mutations
	@param {Object<string, function(...?):*>} mutations
	@param {*=} init_arg
	@return {!Array}
*/
export const hook_model = (mutations, init_arg) => {
	DEBUG && (
		assert_hook(HOOK.MODEL, false_, null_),
		(typeof mutations !== 'object' || !mutations) &&
			error('mutations object required'),
		typeof mutations['init'] !== 'function' &&
			error('init mutation required for initial value')
	);
	mutations = /** @type{!Object} */ (mutations);

	if (current_slots_index < current_slots.length)
		return /** @type {!Array} */ (current_slots[current_slots_index++].hvalue);

	const current_ = /** @type {TYPE_INSTANCE} */ (current);
	const current_slots_ = /** @type {TYPE_SLOTS} */ (current_slots);
	const stack = DEBUG ? stack_get() : '';
	const slot = [
		DEBUG
		?	callback_wrap(mutations['init'], [null_, init_arg], stack + ' -> #init')
		:	mutations['init'](null_, init_arg),
		{},
	];
	DEBUG &&
		callback_wrap(state_check, [slot[0]], stack + ' -> #init');

	// FIXME CLOSURE COMPILER duplicated as ...args always causes polyfill instead of plain arguments and function() is kept in newer built
	if (LEGACY || RJS) {
		const keys = Object_keys(mutations), keys_length = keys.length;
		for (let i = 0; i < keys_length; ++i) {
			const key = keys[i];
			slot[1][key] = function() {
				VERBOSE && log(
					'model ' + instance_name_get(
						EXTENDED
						?	instance_current_get(current_slots_)
						:	current_
					) + ' -> #' + key,
					arguments
				);
				const value = (
					DEBUG
					?	callback_wrap(
							mutations[key],
							[
								slot[0]
							].concat(arguments),
							stack + ' -> #' + key
						)
					:	mutations[key].apply(
							null_,
							[
								slot[0]
							].concat(arguments)
						)
				);
				if (slot[0] !== value) {
					DEBUG &&
						callback_wrap(state_check, [value], stack + ' -> #' + key);
					slot[0] = value;
					EXTENDED ? dirtify_slots(current_slots_) : dirtify_instance(current_);
					if (
						EXTENDED
						?	current_slots === current_slots_
						:	current === current_
					) throw dom_cache;
				}
				return value;
			};
		}
	}
	else {
		for (const key of Object_keys(mutations)) {
			slot[1][key] = (...args) => {
				VERBOSE && log(
					'model ' + instance_name_get(
						EXTENDED
						?	instance_current_get(current_slots_)
						:	current_
					) + ' -> #' + key,
					args
				);
				const value = (
					DEBUG
					?	callback_wrap(
							mutations[key],
							[
								slot[0],
								...args
							],
							stack + ' -> #' + key
						)
					:	mutations[key](slot[0], ...args)
				);
				if (slot[0] !== value) {
					DEBUG &&
						callback_wrap(state_check, [value], stack + ' -> #' + key);
					slot[0] = value;
					EXTENDED ? dirtify_slots(current_slots_) : dirtify_instance(current_);
					if (
						EXTENDED
						?	current_slots === current_slots_
						:	current === current_
					) throw dom_cache;
				}
				return value;
			};
		}
	}
	current_slots[current_slots_index++] = /** @type {TYPE_SLOT} */ ({
		htype: HOOK.MODEL,
		hvalue: slot,
	});
	return slot;
}

/**
	syncs dom attributes
	@param {HTMLElement} dom
	@param {?TYPE_PROPS} attributes null when no attributes are used
	@return {HTMLElement} the same dom for chaining
*/
const hook_dom_common = (dom, attributes) => {
	DEBUG_INTERNAL &&
	!dom &&
		error('hook_dom_common without dom');

	DEBUG &&
		assert_hook_equal(!attributes, 'attributes presence');

	if (attributes) {
		// FIXME CLOSURE COMPILER make parameter/locals when inlining is fixed
		let key, classes, flag;
		/** @requireInlining */
		const change_react = () => {
			DEBUG &&
			key.length > 1 &&
			key.charAt(0).toLowerCase() !== key.charAt(0) &&
				error('capital prop: ' + key);

			switch (
				LEGACY
				?	key
				:	key.charCodeAt(0)
			) {
			case (
				LEGACY
				?	'F'
				:	70
			): {
				DEBUG && (
					typeof attributes.F === 'object' &&
					attributes.F ||
						error('invalid css flags')
				);

				classes = '';
				if (LEGACY || RJS) {
					for (flag in attributes.F)
						if (attributes.F[flag])
							classes += flag + ' ';
				}
				else {
					for (
						flag of Object_keys(
							/** @type {!Object} */ (attributes.F)
						)
					)
						if (attributes.F[flag])
							classes += flag + ' ';
				}
				dom.className = classes;

				VERBOSE && log(
					'dom flags',
					classes
				);
				break;
			}
			case (
				LEGACY
				?	'R'
				:	82
			):
				DEBUG &&
				typeof attributes.R !== 'function' &&
					error('invalid ref');
				if (DEBUG)
					(0, attributes.R)(dom);
				else
					attributes.R(dom);
			case (
				LEGACY
				?	'C'
				:	67
			):
			case (
				LEGACY
				?	'D'
				:	68
			):
			case (
				LEGACY
				?	'S'
				:	83
			):
				break;
			default:
				DEBUG &&
				key.charCodeAt(0) < 97 &&
					error('invalid prop: ' + key);
				VERBOSE && log('dom prop ' + key, attributes[key]);
				dom[key] = attributes[key];
			}
		};
		if (LEGACY || RJS) {
			const keys = hook_object_changes(attributes), keys_length = keys.length;
			for (let i = 0; i < keys_length; ++i) {
				key = keys[i];
				change_react();
			}
		}
		else {
			for (key of hook_object_changes(attributes))
				change_react();
		}

		DEBUG &&
			assert_hook_equal(!attributes.D, 'dataset presence');
		if (attributes.D) {
			// FIXME CLOSURE COMPILER make parameter when inlining is fixed
			let key;
			/** @requireInlining */
			const data_set = () => {
				VERBOSE && log('dom data ' + key + '=' + attributes.D[key]);
				if (LEGACY || RJS)
					dom.setAttribute(
						'data-' + (
							key
								.replace(regexp_uppercase, '-$&')
								.toLowerCase()
						),
						/** @type {string} */ (attributes.D[key])
					);
				else
					dom.dataset[key] = /** @type {string} */ (attributes.D[key]);
			};
			if (LEGACY || RJS) {
				const keys = hook_object_changes(attributes.D), keys_length = keys.length;
				for (let i = 0; i < keys_length; ++i) {
					key = keys[i];
					data_set();
				}
			}
			else {
				for (key of hook_object_changes(attributes.D))
					data_set();
			}
		}

		DEBUG &&
			assert_hook_equal(!attributes.S, 'style presence');
		if (attributes.S) {
			/** @requireInlining */
			const style_set = key => {
				VERBOSE && log('dom css ' + key + '=' + attributes.S[key]);
				dom.style[key] = attributes.S[key];
			};
			if (LEGACY || RJS) {
				const keys = hook_object_changes(attributes.S), keys_length = keys.length;
				for (let i = 0; i < keys_length; ++i) {
					const key = keys[i];
					style_set(key);
				}
			}
			else {
				for (const key of hook_object_changes(attributes.S))
					style_set(key);
			}
		}
	}
	return dom;
}

/**
	turns function component into dom component
	@param {string} descriptor
	@param {TYPE_PROPS=} attributes
	@return {HTMLElement}
*/
export const hook_dom = (descriptor, attributes) => (
	DEBUG && (
		assert_hook(null_, true_, null_),
		current = /** @type {TYPE_INSTANCE} */ (current),
		current.dom
		?	current_first && current.iparent && error('hook_dom called twice')
		:	current_first || error('hook_dom skipped before'),
		attributes && (
			attributes.C &&
				error('hook_dom cannot have childs'),
			attributes.R &&
				error('hook_dom cannot have a ref')
		)
	),
	hook_dom_common(
		current.dom || (
			current.dom = /** @type {HTMLElement} */ (
				dom_get(descriptor)
				.cloneNode(true_)
			)
		),
		attributes || null_
	)
)


/// INTERFACE ///

/**
	use a component with props and childs
	@param {TYPE_COMPONENT} component_
	@param {?TYPE_PROPS=} props
	@param {Array<TYPE_INSTANCE_CALL_OPTIONAL>=} childs
	@return {TYPE_INSTANCE_CALL}
*/
export const node = (component_, props, childs) => (
	DEBUG && (
		typeof component_ === 'string' &&
			error('component expected, use node_dom instead'),
		childs &&
		childs.constructor !== Array_ &&
			error('invalid childs type')
	),
	/** @type {TYPE_INSTANCE_CALL} */ (Object_freeze({
		component_,
		props: (
			props
			?	Object_freeze(
					childs
					?	(
							props.C = /** @type {Array<?>} */ (Object_freeze(childs)),
							props
						)
					:	props
				)
			:	(
					childs
					?	/** @type {TYPE_PROPS} */ (Object_freeze({
						C: Object_freeze(childs),
					}))
					:	null_
				)
		)
	}))
)

/**
	create/use a component with props for each list item
	@param {TYPE_COMPONENT} component_
	@param {TYPE_LIST} list_data
	@param {TYPE_PROPS=} props
	@return {TYPE_INSTANCE_CALL}
*/
export const node_map = (component_, list_data, props) => (
	node(
		/** @type {TYPE_COMPONENT} */ (instance_render),
		{
			component_,
			list_data,
			props: props || null_
		}
	)
)

/**
	mounts the root component
	@param {TYPE_COMPONENT} component_
	@param {HTMLElement=} dom
	@param {?TYPE_PROPS=} props
*/
export const init = (component_, dom = document_.body, props = null_) => {
	VERBOSE && log('init');

	DEBUG && (
		typeof component_ !== 'function' &&
			error('no init function specified'),
		dom.innerHTML != null_ ||
			error('invalid component_ element'),
		dom['_lui_used'] &&
			error('root element already mounted'),
		dom['_lui_used'] = 1
	);

	dom = /** @type {HTMLElement} */ (dom);

	dom.innerHTML = '';

	if (DEBUG) {
		component_['name_'] = '$root';
	}

	const instance = {
		icall: {
			component_,
			props,
		},
		props_comp: null_,
		iparent: null_,
		ilevel: 0,
		parent_index: 0,
		slots: [],
		childs: null_,
		dom,
		dom_first: dom,
		dirty: false_,
		needs_unmount: false_,
	};
	if (EXTENDED) instance.slots[0] = {
		htype: HOOK.HEAD_INSTANCE,
		hinstance: instance,
	};

	dirtify_instance(instance);
}

/**
	get latest rerendering call time
	@return {number}
*/
export const now = () => (
	render_time
)

/**
	update dirty instances
*/
const render = () => {
	current_first = render_time <= 0;
	VERBOSE && log('render ' + (current_first ? 'initial' : 'again'));

	render_time = Date_.now();

	// in case there was a synchronous rerender after an asynchronous one was requested
	rerender_requested && (
		LEGACY
		?	cancelAnimationFrame_(rerender_requested)
		:	cancelAnimationFrame(rerender_requested)
	);

	rerender_deferred = true_;
	rerender_requested = 0;

	let queue;
	let rerender_count = 0;
	while (
		(queue = render_queue).length
	) {
		DEBUG &&
		++rerender_count > 10 &&
			error('rerender loop detected');
		render_queue = [];
		// FIXME CLOSURE COMPILER uncomment after https://github.com/google/closure-compiler/blob/master/src/com/google/javascript/jscomp/InlineFunctions.java#L328-L338
		// /** @requireInlining */
		const group_render = group => {
			/** @requireInlining */
			const current_render = () => {
				// simple update?
				if (current.dom) {
					instance_render(null_, null_);
				}
				// complicated update?
				else {
					//get parent element and next sibling
					let dom_parent = null_;
					let dom_after = null_;
					let dom_first = current.dom_first;
					let dom_parent_instance = current;
					let instance = current;

					DEBUG_INTERNAL &&
					!current.iparent &&
						error('detached instance without dom');

					while (
						!(
							dom_parent = (
								dom_parent_instance = dom_parent_instance.iparent
							).dom
						)
					) {}

					do {
						let index = instance.parent_index;
						const {childs} = (
							instance = instance.iparent
						);
						const childs_length = childs.length;

						while (
							++index < childs_length &&
							(
								!childs[index] ||
								!(
									dom_after = childs[index].dom_first
								)
							)
						) {}
					}
					while (
						!dom_after &&
						instance !== dom_parent_instance
					);

					instance = current;

					instance_render(
						dom_parent,
						dom_after
					);

					if (instance.dom_first !== dom_first)
					while (!instance.iparent.dom) {
						const {iparent} = instance;
						// a different previous first node belongs to an unaffected earlier sibling?
						if (
							dom_first &&
							iparent.dom_first !== dom_first
						) break;
						// old first nodes match, all preceding siblings are empty?
						// find new first dom node
						dom_first = iparent.dom_first;
						let dom_first_new = null_;
						const {childs} = iparent, childs_length = childs.length;
						for (
							let index = (
								iparent.dom_first === dom_first
								?	instance.parent_index
								:	0
							), child;
							index < childs_length;
							++index
						) {
							if (
								(
									child = childs[index]
								) && (
									dom_first_new = child.dom_first
								)
							)
								break;
						}
						if (dom_first_new === dom_first) break;
						iparent.dom_first = dom_first_new;
						instance = iparent;
					}
				}
				current_first = false_;
			};
			if (LEGACY) {
				const group_length = group.length;
				for (let i = 0; i < group_length; ++i) {
					(
						current = group[i]
					) &&
					current.dirty &&
						current_render();
				}
			}
			else if (RJS) {
				const group_length = group.length;
				for (let i = 0; i < group_length; ++i) {
					(
						current = group[i]
					).dirty &&
						current_render();
				}
			}
			else {
				for (current of group)
					current.dirty &&
						current_render();
			}
		};
		if (LEGACY || RJS) {
			const queue_length = queue.length;
			for (let i = 0, group; i < queue_length; ++i)
				(
					group = queue[i]
				) && group_render(group);
		}
		else {
			for (const group of queue)
				group &&
					group_render(group);
		}
	}
	rerender_deferred = false_;

	if (DEBUG) current = current_slots = null_;
	else if (EXTENDED) current_slots = null_;
	else current = null_;

	if (render_queue_next.length) {
		render_queue = render_queue_next;
		render_queue_next = queue;
		rerender_request();
	}
}

/**
	raf wrapper
	@return {number} raf id
	@noinline
*/
const rerender_request = () => (
	VERBOSE && log('animation frame requested'),
	rerender_requested ||= (
		LEGACY
		?	requestAnimationFrame_(render)
		:	requestAnimationFrame(render)
	)
)

/**
	do not automatically render on state changes
	@return {number} raf id
*/
export const defer = () => (
	DEBUG &&
	current &&
		error('defer while rendering'),

	VERBOSE && log('rerendering deferred'),

	rerender_deferred = true_,
	rerender_request()
)

/**
	render deferred changes now
*/
export const defer_end = (
	DEBUG
	?	() => (
		current &&
			error('defer_end while rendering'),
		rerender_deferred ||
			error('nothing was deferred'),

		VERBOSE && log('rerendering rectified now'),

		render()
	)
	:	render
)


/// DOM COMPONENTS ///

/**
	use a dom component with props and childs
	@param {string} descriptor
	@param {?TYPE_PROPS=} props
	@param {Array<TYPE_INSTANCE_CALL_OPTIONAL>=} childs
	@return {TYPE_INSTANCE_CALL}
*/
export const node_dom = (descriptor, props, childs) => (
	node(
		component_dom_get(descriptor),
		props,
		childs
	)
)

/**
	returns the described dom
	@param {string} descriptor
	@return {HTMLElement}
*/
const dom_get = descriptor => {
	let dom = dom_cache[descriptor];
	if (!dom) {
		VERBOSE && log('dom create ' + descriptor);

		DEBUG &&
		descriptor.startsWith('#') &&
			error('dom: unknown handle');

		const index_sqb = descriptor.indexOf('[');
		const tag = (
			index_sqb < 0
			?	descriptor
			: LEGACY
			?	descriptor.substring(0, index_sqb)
			:	descriptor.substr(0, index_sqb)
		);

		DEBUG && (
			tag.length === 0 ||
			tag !== tag.toLowerCase() ||
			tag.includes(' ') ||
			tag.includes('#') ||
			tag.includes('.')
		) &&
			error('dom: invalid tag');

		dom_cache[descriptor] = dom = /** @type {HTMLElement} */ (
			document_.createElement(tag)
		);

		if (index_sqb > 0) {
			DEBUG &&
			!descriptor.endsWith(']') &&
				error('dom: ] missing');

			/** @requireInlining */
			const attribute_set = sqbi => {
				DEBUG &&
				!sqbi &&
					error('dom: empty attribute');

				DEBUG &&
				(
					sqbi.includes('[') ||
					sqbi.includes(']')
				) &&
					error('dom: attributes screwed up');

				const eqi = sqbi.indexOf('=');

				DEBUG &&
				sqbi.includes(' ') && (
					eqi < 0 ||
					sqbi.indexOf(' ') < eqi
				) &&
					error('dom: space in attribute name');

				if (LEGACY || RJS) { // needed for #57
					const key = (
						LEGACY
						?	sqbi.substring(0, eqi)
						:	sqbi.substr(0, eqi)
					);
					eqi < 0
					?	dom[sqbi] = true_
					: flag_style_writable || key !== 'style'
					?	dom[key] = sqbi.substr(eqi + 1)
					:	dom.setAttribute(
							key,
							sqbi.substr(eqi + 1)
						);
				}
				else {
					eqi > 0
					?	dom[
							LEGACY
							?	sqbi.substring(0, eqi)
							:	sqbi.substr(0, eqi)
						] = sqbi.substr(eqi + 1)
					:	dom[sqbi] = true_;
				}
			};
			if (LEGACY || RJS) {
				const attributes = (
					descriptor.substring(
						index_sqb + 1,
						descriptor.length - 1
					)
					.split('][')
				), attributes_length = attributes.length;
				for (let i = 0, sqbi; i < attributes_length; ++i)
					attribute_set(
						sqbi = attributes[i]
					);
			}
			else {
				for (const sqbi of
					descriptor.substring(
						index_sqb + 1,
						descriptor.length - 1
					).split('][')
				)
					attribute_set(sqbi);
			}
		}
	}
	return dom;
}

/**
	registers a dom template
	@param {string} handle
	@param {string} descriptor
	@param {?TYPE_PROPS=} attributes
*/
export const dom_define = (handle, descriptor, attributes) => {
	DEBUG &&
	dom_cache['#' + handle] &&
		error('dom_define: handle exists');

	let dom = dom_get(descriptor);
	if (attributes) {
		DEBUG &&
		attributes && (
			attributes.C &&
				error('dom_define cannot have childs'),
			attributes.R &&
				error('dom_define cannot have a ref')
		);

		dom = dom.cloneNode(true_);
		if (attributes.D) {
			Object_assign(dom.dataset, attributes.D);
			delete attributes.D;
		}
		if (attributes.S) {
			Object_assign(dom.style, attributes.S);
			delete attributes.S;
		}
		Object_assign(
			dom,
			attributes
		);
	}
	dom_cache['#' + handle] = dom;
}

/**
	returns dom component for descriptor
	@param {string} descriptor
	@return {TYPE_COMPONENT}
*/
const component_dom_get = descriptor => {
	DEBUG &&
	(
		!descriptor ||
		typeof descriptor !== 'string'
	) &&
		error('dom: descriptor string expected');

	let component = component_dom_cache[descriptor];
	if (!component) {
		const dom = dom_get(descriptor);
		/**
			@type {TYPE_COMPONENT}
		*/
		component_dom_cache[descriptor] = component = props => (
			current = /** @type {TYPE_INSTANCE} */ (current),
			hook_dom_common(
				(
					current_first
					?	(
						current.dom = /** @type {HTMLElement} */ (
							dom.cloneNode(true_)
						)
					)
					:	current.dom
				),
				props
			),
			props && props.C || null_
		);

		DEBUG && (
			component['name_'] = '$' + descriptor
		);
	}
	return component;
}

/**
	only exported for unit testing, in production it should never be needed!
*/
export const reset = () => {
	// core rendering state
	current = current_slots = null_;
	current_slots_index = rerender_requested = 0;
	rerender_deferred = false_;
	render_queue = [];
	render_queue_next = [];

	// cancel pending raf
	if (LEGACY) cancelAnimationFrame_(rerender_requested);
	else cancelAnimationFrame(rerender_requested);

	VERBOSE &&
		log('reset');
}

DEBUG && (
	window_.onerror = () => (
		current &&
			log('error in component'),
		render_queue = render_queue_next = [],
		false_
	)
);


/// POLYFILLS ///

if (LEGACY || RJS) {
	const Array_prototype = Array_.prototype;
	const String_prototype = String.prototype;
	if (LEGACY) {
		requestAnimationFrame_ = window_.requestAnimationFrame;
		cancelAnimationFrame_ = window_.cancelAnimationFrame;
	}


	Object_['entries'] || ( // chrome < 54

	Object_['entries'] =
	/**
		@type {function(!Object):!Array<!Array<*>>}
	*/
	(object => {
		var result = [];
		for (var key in object) {
			result.push([key, object[key]]);
		}
		return result;
	}),


	Array_prototype['fill'] || ( // chrome < 45 || ie

	Array_prototype['fill'] =
	/**
		@type {function(this:Array, *):!Array}
	*/
	(function(value) {
		DEBUG &&
		arguments.length > 1 &&
			error('fill polyfill does not support start/end');

		for (
			var length = this.length,
				index = 0;
			index < length;
			++index
		) {
			this[index] = value;
		}
		return this;
	}),


	!LEGACY || cancelAnimationFrame_ || ( // chrome < 24 || ie < 10

	requestAnimationFrame_ = (
		(
			cancelAnimationFrame_ =
				window_.mozCancelAnimationFrame ||
				window_.webkitCancelAnimationFrame
		)
		?	(
			window_.mozRequestAnimationFrame ||
			window_.webkitRequestAnimationFrame
		)
		:	(
			cancelAnimationFrame_ = clearTimeout_,
			function(callback) {
				return setTimeout_(callback, 20);
			}
		)
	),


	Date_['now'] || ( // chrome < 5 || ie < 9

	Date_['now'] = function() {
		return (
			/** @type {{getTime: function():number}} */ (new (
				/** @type {function(new:Date)} */ (Date_)
			))
		).getTime();
	},


	Array_prototype['map'] || ( // ie < 9

	Array_prototype['filter'] =
	/**
		@type {function(this:Array, function(*, number):boolean):!Array}
	*/
	(function(callback) {
		DEBUG &&
		arguments.length > 2 &&
			error('filter polyfill does not support thisArg');

		for (
			var result = [],
				length = this.length,
				result_index = -1,
				index = 0;
			index < length;
			++index
		) {
			callback(this[index], index) &&
				(result[++result_index] = this[index]);
		}
		return result;
	}),

	Array_prototype['find'] =
	/**
	 * @type {function(this:Array, function(*, number):boolean):*}
	*/
	(function(callback) {
		DEBUG &&
		arguments.length > 2 &&
			error('find polyfill does not support thisArg');

		var index = this.findIndex(callback);
		if (index >= 0) {
			return this[index];
		}
	}),

	Array_prototype['findIndex'] =
	Array_prototype['forEach'] =
	/**
		@type {function(this:Array, function(*, number):boolean):number}
	*/
	(function(callback) {
		DEBUG &&
		arguments.length > 2 &&
			error('findIndex/forEach polyfill does not support thisArg');

		for (
			var length = this.length,
				index = 0;
			index < length;
			++index
		) {
			if (callback(this[index], index)) {
				return index;
			}
		}
		return -1;
	}),

	Array_prototype['includes'] =
	String_prototype['includes'] =
	/**
		@type {function(this:(Array|String), *):boolean}
	*/
	(function(value) {
		DEBUG &&
		arguments.length > 1 &&
			error('includes polyfill does not support fromIndex');

		return this.indexOf(value) >= 0;
	}),

	Array_prototype['indexOf'] =
	/**
		@type {function(this:Array, *, number=):number}
	*/
	(function(search, index) {
		index = index || 0;
		for (
			var length = this.length;
			index < length;
			++index
		) {
			if (this[index] === search) {
				return index;
			}
		}
		return -1;
	}),

	Array_prototype['map'] =
	/**
		@type {function(this:Array, function(*, number):*):!Array}
	*/
	(function(callback) {
		DEBUG &&
		arguments.length > 1 &&
			error('map polyfill does not support thisArg');

		for (
			var result = [],
				length = this.length,
				index = 0;
			index < length;
			++index
		) {
			result[index] = callback(this[index], index);
		}
		return result;
	}),

	Array_prototype['some'] =
	/**
		@type {function(this:Array, function(*, number):boolean):boolean}
	*/
	(function(callback) {
		DEBUG &&
		arguments.length > 1 &&
			error('some polyfill does not support thisArg');

		return this.findIndex(callback) >= 0;
	}),


	Array_prototype['push'] || ( // ie < 6

	Array_prototype['push'] =
	/**
		@type {function(this:Array, *)}
	*/
	(function(item) {
		DEBUG &&
		arguments.length > 1 &&
			error('push polyfill supports only 1 item');

		this[this.length] = item;
	}),

	Function.prototype['apply'] =
	/**
		@type {function(this:Function, ...*):*}
	*/
	(function(this_, args) {
		this_ == null_
		?	(window_['_'] = this, this_ = window_)
		:	(Object_.prototype['_'] = this);
		switch (args ? args.length : 0) {
		case 0:
			return this_['_']();
		case 1:
			return this_['_'](args[0]);
		case 2:
			return this_['_'](args[0], args[1]);
		case 3:
			return this_['_'](args[0], args[1], args[2]);
		case 4:
			return this_['_'](args[0], args[1], args[2], args[3]);
		case 5:
			return this_['_'](args[0], args[1], args[2], args[3], args[4]);
		default:
			DEBUG &&
			args.length > 6 &&
				error('apply polyfill supports only up to 6 arguments');

			return this_['_'](args[0], args[1], args[2], args[3], args[4], args[5]);
		}
	}),


	Array_prototype['join'] || ( // ie < 5

	Array_prototype['concat'] =
	/**
		@type {function(this:Array, ...!Array):!Array}
	*/
	(function() {
		for (
			var args = arguments,
				source = this,
				result = [],
				sources_length = args.length,
				source_length = source.length,
				sources_index = 0,
				source_index = 0,
				result_index = -1;
			source_index < source_length;
			++source_index
		) {
			result[++result_index] = source[source_index];
		}
		for (
			;
			sources_index < sources_length;
			++sources_index
		)
		for (
			source_length = (
				source_index = 0,
				source = args[sources_index]
			).length;
			source_index < source_length;
			++source_index
		) {
			result[++result_index] = source[source_index];
		}
		return result;
	}),

	Array_prototype['join'] =
	/**
		@type {function(this:Array, string):string}
	*/
	(function(separator) {
		for (
			var result = '',
				length = this.length - 1,
				index = 0;
			index < length;
			++index
		) {
			result += this[index] + separator;
		}
		if (index < length + 1) {
			result += this[index];
		}
		return result;
	}),

	String_prototype['charAt'] =
	/**
		@type {function(this:string, number):string}
	*/
	(function(index) {
		return this[index];
	}),

	String_prototype['indexOf'] =
	/**
		@type {function(this:string, string, number=):number}
	*/
	(function(search, index) {
		search = search[0];
		index = index || 0;
		for (
			var length = this.length;
			index < length;
			++index
		) {
			if (this[index] === search) {
				return index;
			}
		}
		return -1;
	}),

	String_prototype['split'] =
	/**
		@type {function(this:string, string):!Array<string>}
	*/
	(function(separator) {
		// limit argument ignored
		for (
			var result = [],
				length = this.length,
				separator_length = separator.length,
				result_index = -1,
				index_head = 0,
				index_tail = 0;
			(index_tail = this.indexOf(separator, index_head)) >= 0;
			index_head = index_tail + separator_length
		) {
			result[++result_index] = this.substring(index_head, index_tail);
		}
		if (index_head < length) {
			result[++result_index] = this.substr(index_head);
		}
		return result;
	}),

	String_prototype['substr'] =
	/**
		@type {function(this:string, number):string}
	*/
	(function(start) {
		DEBUG &&
		arguments.length > 1 &&
			error('substr polyfill does not support length');

		return this.substring(start, this.length);
	}),

	String_prototype['substring'] =
	/**
		@type {function(this:string, number, number):string}
	*/
	(function(start, end) {
		DEBUG && (
			start >= 0 ||
				error('substring polyfill needs positive start'),
			end >= 0 ||
				error('substring polyfill needs positive end'),
			end < start &&
				error('substring polyfill start must be before end')
		);

		for (
			var result = '';
			start < end;
			++start
		) {
			result += this[start];
		}
		return result;
	})

	)))))));
}
